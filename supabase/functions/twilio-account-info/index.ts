const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const sid = Deno.env.get('TWILIO_ACCOUNT_SID');
    const token = Deno.env.get('TWILIO_AUTH_TOKEN');
    const from = Deno.env.get('TWILIO_PHONE_NUMBER');

    if (!sid || !token) {
      return new Response(JSON.stringify({ error: 'Twilio creds not set' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const creds = btoa(`${sid}:${token}`);
    const acctRes = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}.json`, {
      headers: { Authorization: `Basic ${creds}` },
    });
    const acct = await acctRes.json();

    return new Response(JSON.stringify({
      account_sid: sid,
      account_sid_masked: sid.slice(0, 6) + '...' + sid.slice(-4),
      friendly_name: acct.friendly_name,
      status: acct.status,
      type: acct.type,
      owner_account_sid: acct.owner_account_sid,
      date_created: acct.date_created,
      twilio_phone_number: from,
    }, null, 2), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
