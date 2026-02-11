import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const url = new URL(req.url);
    const action = url.searchParams.get('action');

    // ---- USER: Submit a change request ----
    if (req.method === 'POST' && !action) {
      const authHeader = req.headers.get('Authorization');
      if (!authHeader) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
      }

      const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
      const userClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authHeader } }
      });
      const { data: { user }, error: authError } = await userClient.auth.getUser();
      if (authError || !user) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
      }

      const { field_name, requested_value } = await req.json();

      if (!['full_name', 'email'].includes(field_name) || !requested_value) {
        return new Response(JSON.stringify({ error: 'Invalid request' }), { status: 400, headers: corsHeaders });
      }

      // Check for existing pending request
      const { data: existing } = await supabase
        .from('profile_change_requests')
        .select('id')
        .eq('user_id', user.id)
        .eq('field_name', field_name)
        .eq('status', 'pending')
        .maybeSingle();

      if (existing) {
        return new Response(JSON.stringify({ error: 'A pending request already exists for this field' }), { status: 409, headers: corsHeaders });
      }

      // Get current value
      let currentValue = '';
      if (field_name === 'email') {
        currentValue = user.email || '';
      } else {
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('user_id', user.id)
          .single();
        currentValue = profile?.full_name || '';
      }

      // Insert request
      const { data: request, error: insertError } = await supabase
        .from('profile_change_requests')
        .insert({
          user_id: user.id,
          field_name,
          current_value: currentValue,
          requested_value,
          status: 'pending'
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Notify admin WordPress site
      const webhookUrl = Deno.env.get('WEBSITE_WEBHOOK_URL');
      if (webhookUrl) {
        try {
          await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'profile_change_request',
              request_id: request.id,
              user_id: user.id,
              user_email: user.email,
              field_name,
              current_value: currentValue,
              requested_value,
              approve_url: `${supabaseUrl}/functions/v1/profile-change-request?action=approve&request_id=${request.id}`,
              reject_url: `${supabaseUrl}/functions/v1/profile-change-request?action=reject&request_id=${request.id}`,
            })
          });
        } catch (e) {
          console.error('Failed to notify admin site:', e);
        }
      }

      return new Response(JSON.stringify({ success: true, request_id: request.id }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // ---- ADMIN CALLBACK: Approve or Reject ----
    if (action === 'approve' || action === 'reject') {
      const requestId = url.searchParams.get('request_id');
      if (!requestId) {
        return new Response(JSON.stringify({ error: 'Missing request_id' }), { status: 400, headers: corsHeaders });
      }

      const { data: changeReq, error: fetchError } = await supabase
        .from('profile_change_requests')
        .select('*')
        .eq('id', requestId)
        .single();

      if (fetchError || !changeReq) {
        return new Response(JSON.stringify({ error: 'Request not found' }), { status: 404, headers: corsHeaders });
      }

      if (changeReq.status !== 'pending') {
        return new Response(JSON.stringify({ error: 'Request already processed' }), { status: 400, headers: corsHeaders });
      }

      if (action === 'approve') {
        // Apply the change
        if (changeReq.field_name === 'full_name') {
          await supabase
            .from('profiles')
            .update({ full_name: changeReq.requested_value, name_changed: true, updated_at: new Date().toISOString() })
            .eq('user_id', changeReq.user_id);
        } else if (changeReq.field_name === 'email') {
          await supabase.auth.admin.updateUserById(changeReq.user_id, { email: changeReq.requested_value });
        }

        await supabase
          .from('profile_change_requests')
          .update({ status: 'approved', reviewed_at: new Date().toISOString() })
          .eq('id', requestId);

        return new Response(JSON.stringify({ success: true, message: 'Request approved and change applied' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      } else {
        await supabase
          .from('profile_change_requests')
          .update({ status: 'rejected', reviewed_at: new Date().toISOString() })
          .eq('id', requestId);

        return new Response(JSON.stringify({ success: true, message: 'Request rejected' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
    }

    return new Response(JSON.stringify({ error: 'Invalid request' }), { status: 400, headers: corsHeaders });
  } catch (error) {
    console.error('Error:', error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: corsHeaders });
  }
});
