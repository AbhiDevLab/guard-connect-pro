import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface TriggerRequest {
  sos_id?: string;
  client_id?: string;
  device_id?: string;
  action: 'start' | 'stop' | 'test';
}

interface SmartDevice {
  id: string;
  client_id: string;
  device_type: string;
  device_brand: string;
  device_name: string;
  webhook_url: string | null;
  phone_number: string | null;
  is_enabled: boolean;
}

// Short TwiML that just rings the SIM briefly. The GSM siren detects the
// incoming ring/call and triggers the alarm — we don't need to "say" anything.
// We Pause for ~15s so the GSM device has time to register the call, then hang up.
const GSM_RING_TWIML = `<Response><Pause length="15"/><Hangup/></Response>`;

async function triggerGsmSiren(
  device: SmartDevice,
  twilio: { sid: string; token: string; from: string },
): Promise<{ success: boolean; status?: number; error?: string; call_sid?: string }> {
  if (!device.phone_number) {
    return { success: false, error: 'Device is missing a phone number' };
  }

  const credentials = btoa(`${twilio.sid}:${twilio.token}`);
  const form = new URLSearchParams();
  form.append('To', device.phone_number);
  form.append('From', twilio.from);
  form.append('Twiml', GSM_RING_TWIML);
  // Auto-hang up after 20s as a safety net (siren only needs the ring).
  form.append('Timeout', '20');

  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${twilio.sid}/Calls.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    },
  );

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('Twilio call failed for', device.device_name, body);
    return { success: false, status: res.status, error: body?.message ?? 'Twilio error' };
  }
  return { success: true, status: res.status, call_sid: body?.sid };
}

async function triggerWebhookSiren(
  device: SmartDevice,
  action: string,
  sos_id?: string,
): Promise<{ success: boolean; status?: number; error?: string }> {
  if (!device.webhook_url) {
    return { success: false, error: 'Device is missing a webhook URL' };
  }

  let payload: Record<string, unknown> = { action };
  if (device.device_brand === 'ifttt') {
    payload = {
      value1: action,
      value2: sos_id || 'manual_test',
      value3: new Date().toISOString(),
    };
  } else if (device.device_brand === 'home_assistant') {
    payload = { action, entity_id: device.device_name, sos_id };
  }

  const res = await fetch(device.webhook_url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  return { success: res.ok, status: res.status };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const TWILIO_ACCOUNT_SID = Deno.env.get('TWILIO_ACCOUNT_SID');
    const TWILIO_AUTH_TOKEN = Deno.env.get('TWILIO_AUTH_TOKEN');
    const TWILIO_PHONE_NUMBER = Deno.env.get('TWILIO_PHONE_NUMBER');

    const { sos_id, client_id, device_id, action }: TriggerRequest = await req.json();
    console.log('Trigger smart siren request:', { sos_id, client_id, device_id, action });

    // Resolve target client from sos_id if needed
    let targetClientId = client_id;
    if (sos_id && !targetClientId) {
      const { data: sosAlert, error: sosError } = await supabase
        .from('sos_alerts')
        .select('client_id')
        .eq('id', sos_id)
        .single();
      if (sosError) {
        return new Response(
          JSON.stringify({ error: 'SOS alert not found', details: sosError }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
      }
      targetClientId = sosAlert.client_id;
    }

    if (!targetClientId && !device_id) {
      return new Response(
        JSON.stringify({ error: 'client_id or device_id is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // Fetch siren devices (single one if device_id was provided, otherwise all enabled for the client)
    let query = supabase
      .from('client_smart_devices')
      .select('*')
      .eq('device_type', 'siren');

    if (device_id) {
      query = query.eq('id', device_id);
    } else {
      query = query.eq('client_id', targetClientId!).eq('is_enabled', true);
    }

    const { data: devices, error: devicesError } = await query;
    if (devicesError) {
      return new Response(
        JSON.stringify({ error: 'Failed to fetch devices', details: devicesError }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    if (!devices || devices.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: 'No siren devices configured', triggered: 0 }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    // GSM sirens only react to incoming calls — "stop" is a no-op for them.
    const effectiveAction = action;

    const results = await Promise.allSettled(
      (devices as SmartDevice[]).map(async (device) => {
        try {
          let result;
          if (device.device_brand === 'gsm_call') {
            if (effectiveAction === 'stop') {
              // Nothing to do — the siren auto-stops on its own timer.
              return {
                device_id: device.id,
                device_name: device.device_name,
                success: true,
                skipped: 'stop is a no-op for GSM sirens',
              };
            }
            if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_PHONE_NUMBER) {
              return {
                device_id: device.id,
                device_name: device.device_name,
                success: false,
                error: 'Twilio is not configured on the server',
              };
            }
            result = await triggerGsmSiren(device, {
              sid: TWILIO_ACCOUNT_SID,
              token: TWILIO_AUTH_TOKEN,
              from: TWILIO_PHONE_NUMBER,
            });
          } else {
            result = await triggerWebhookSiren(device, effectiveAction, sos_id);
          }

          if (result.success) {
            await supabase
              .from('client_smart_devices')
              .update({ last_triggered_at: new Date().toISOString() })
              .eq('id', device.id);
          }

          return {
            device_id: device.id,
            device_name: device.device_name,
            ...result,
          };
        } catch (error) {
          console.error(`Error triggering device ${device.device_name}:`, error);
          return {
            device_id: device.id,
            device_name: device.device_name,
            success: false,
            error: error instanceof Error ? error.message : String(error),
          };
        }
      }),
    );

    if (sos_id) {
      await supabase.from('sos_alerts').update({ webhook_sent: true }).eq('id', sos_id);
    }

    const successCount = results.filter(
      (r) => r.status === 'fulfilled' && (r.value as any).success,
    ).length;

    return new Response(
      JSON.stringify({
        success: true,
        triggered: successCount,
        total_devices: devices.length,
        results: results.map((r) => (r.status === 'fulfilled' ? r.value : { error: r.reason })),
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    console.error('Error in trigger-smart-siren:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
