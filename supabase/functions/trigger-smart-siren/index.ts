import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface TriggerRequest {
  sos_id?: string;
  client_id?: string;
  action: 'start' | 'stop' | 'test';
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { sos_id, client_id, action }: TriggerRequest = await req.json();

    console.log('Trigger smart siren request:', { sos_id, client_id, action });

    // Determine client_id from sos_id if not provided
    let targetClientId = client_id;
    
    if (sos_id && !targetClientId) {
      const { data: sosAlert, error: sosError } = await supabase
        .from('sos_alerts')
        .select('client_id')
        .eq('id', sos_id)
        .single();

      if (sosError) {
        console.error('Error fetching SOS alert:', sosError);
        return new Response(
          JSON.stringify({ error: 'SOS alert not found', details: sosError }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      targetClientId = sosAlert.client_id;
    }

    if (!targetClientId) {
      return new Response(
        JSON.stringify({ error: 'client_id is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch all enabled siren devices for this client
    const { data: devices, error: devicesError } = await supabase
      .from('client_smart_devices')
      .select('*')
      .eq('client_id', targetClientId)
      .eq('device_type', 'siren')
      .eq('is_enabled', true);

    if (devicesError) {
      console.error('Error fetching devices:', devicesError);
      return new Response(
        JSON.stringify({ error: 'Failed to fetch devices', details: devicesError }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!devices || devices.length === 0) {
      console.log('No enabled siren devices found for client:', targetClientId);
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'No siren devices configured',
          triggered: 0 
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Found ${devices.length} siren device(s) to trigger`);

    // Trigger each device's webhook
    const results = await Promise.allSettled(
      devices.map(async (device) => {
        try {
          console.log(`Triggering device "${device.device_name}" (${device.device_brand})`);
          
          // Build webhook payload based on brand
          let payload: Record<string, unknown> = { action };
          
          if (device.device_brand === 'ifttt') {
            // IFTTT expects value1, value2, value3 format
            payload = {
              value1: action,
              value2: sos_id || 'manual_test',
              value3: new Date().toISOString(),
            };
          } else if (device.device_brand === 'home_assistant') {
            // Home Assistant webhook format
            payload = {
              action: action,
              entity_id: device.device_name,
              sos_id: sos_id,
            };
          }

          const response = await fetch(device.webhook_url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
          });

          // Update last_triggered_at
          await supabase
            .from('client_smart_devices')
            .update({ last_triggered_at: new Date().toISOString() })
            .eq('id', device.id);

          return {
            device_id: device.id,
            device_name: device.device_name,
            success: response.ok,
            status: response.status,
          };
        } catch (error) {
          console.error(`Error triggering device ${device.device_name}:`, error);
          return {
            device_id: device.id,
            device_name: device.device_name,
            success: false,
            error: error.message,
          };
        }
      })
    );

    // Update SOS alert to mark webhook_sent
    if (sos_id) {
      await supabase
        .from('sos_alerts')
        .update({ webhook_sent: true })
        .eq('id', sos_id);
    }

    const successCount = results.filter(
      (r) => r.status === 'fulfilled' && r.value.success
    ).length;

    console.log(`Triggered ${successCount}/${devices.length} devices successfully`);

    return new Response(
      JSON.stringify({
        success: true,
        triggered: successCount,
        total_devices: devices.length,
        results: results.map((r) => 
          r.status === 'fulfilled' ? r.value : { error: r.reason }
        ),
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in trigger-smart-siren:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
