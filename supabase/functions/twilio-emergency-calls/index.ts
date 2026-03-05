import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface EmergencyCallRequest {
  sos_id: string;
  client_name: string;
  location?: { lat: number; lng: number };
  message?: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const TWILIO_ACCOUNT_SID = Deno.env.get("TWILIO_ACCOUNT_SID");
    const TWILIO_AUTH_TOKEN = Deno.env.get("TWILIO_AUTH_TOKEN");
    const TWILIO_PHONE_NUMBER = Deno.env.get("TWILIO_PHONE_NUMBER");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!TWILIO_ACCOUNT_SID) {
      throw new Error("TWILIO_ACCOUNT_SID is not configured");
    }
    if (!TWILIO_AUTH_TOKEN) {
      throw new Error("TWILIO_AUTH_TOKEN is not configured");
    }
    if (!TWILIO_PHONE_NUMBER) {
      throw new Error("TWILIO_PHONE_NUMBER is not configured");
    }

    // Authenticate the request
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify the user
    const authClient = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: authError } = await authClient.auth.getUser();
    if (authError || !user) {
      console.error("Auth error:", authError);
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("User authenticated for emergency call:", user.id);

    // Use service role client for database operations
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    const { sos_id, client_name, location, message }: EmergencyCallRequest = await req.json();

    if (!sos_id) {
      return new Response(
        JSON.stringify({ error: "sos_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch emergency contacts for this user
    const { data: contacts, error: contactsError } = await supabase
      .from("emergency_contacts")
      .select("*")
      .eq("client_id", user.id)
      .order("priority", { ascending: true })
      .limit(3);

    if (contactsError) {
      console.error("Error fetching contacts:", contactsError);
      return new Response(
        JSON.stringify({ error: "Failed to fetch emergency contacts" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!contacts || contacts.length === 0) {
      console.log("No emergency contacts found for user:", user.id);
      return new Response(
        JSON.stringify({ 
          success: false, 
          message: "No emergency contacts configured",
          calls_made: 0 
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Found ${contacts.length} emergency contacts`);

    // Build TwiML for voice message
    // Customizable voice message - edit the text below to change what recipients hear
    const locationInfo = location 
      ? `Location coordinates: ${location.lat.toFixed(4)} latitude, ${location.lng.toFixed(4)} longitude.`
      : "Location is currently being determined.";
    
    const googleMapsLink = location 
      ? `https://maps.google.com/?q=${location.lat},${location.lng}`
      : null;
    
    // Main emergency message - CUSTOMIZE THIS TEXT
    const mainMessage = `
      Urgent emergency alert from Get A Guards.
      ${client_name || "A client"} needs immediate assistance.
      ${message ? `Message: ${message}.` : ""}
      ${locationInfo}
      ${googleMapsLink ? `A map link has been sent to your phone.` : ""}
      Please respond immediately.
    `.trim().replace(/\s+/g, ' ');

    const emergencyMessage = `
      <Response>
        <Say voice="Polly.Joanna" language="en-US">
          ${mainMessage}
        </Say>
        <Pause length="1"/>
        <Say voice="Polly.Joanna">Press any key to confirm you received this alert.</Say>
        <Gather numDigits="1" timeout="30">
          <Say voice="Polly.Joanna">Waiting for your response.</Say>
        </Gather>
        <Say voice="Polly.Joanna">No response received. We will try again. Goodbye.</Say>
      </Response>
    `.trim();

    // Base64 encode credentials for Twilio API
    const credentials = btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`);
    const twilioBaseUrl = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}`;

    // Build SMS body with location
    const smsBody = [
      `🚨 EMERGENCY ALERT from Get A Guards`,
      `${client_name || "A client"} needs immediate help!`,
      message ? `Message: ${message}` : null,
      googleMapsLink ? `📍 Location: ${googleMapsLink}` : `📍 Location is being determined.`,
      `Please respond immediately.`,
    ].filter(Boolean).join("\n");

    // Make calls AND send SMS to all emergency contacts simultaneously
    const callPromises = contacts.map(async (contact) => {
      const results: { call_success: boolean; sms_success: boolean; call_sid?: string; sms_sid?: string; error?: string } = {
        call_success: false,
        sms_success: false,
      };

      // Voice call
      try {
        console.log(`Initiating call to ${contact.contact_name} at ${contact.phone_number}`);

        const formData = new URLSearchParams();
        formData.append("To", contact.phone_number);
        formData.append("From", TWILIO_PHONE_NUMBER);
        formData.append("Twiml", emergencyMessage);

        const response = await fetch(`${twilioBaseUrl}/Calls.json`, {
          method: "POST",
          headers: {
            "Authorization": `Basic ${credentials}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: formData.toString(),
        });

        const result = await response.json();
        if (response.ok) {
          results.call_success = true;
          results.call_sid = result.sid;
          console.log(`Call initiated to ${contact.contact_name}: ${result.sid}`);
        } else {
          console.error(`Call failed for ${contact.contact_name}:`, result);
          results.error = result.message || "Call failed";
        }
      } catch (err) {
        console.error(`Call error for ${contact.contact_name}:`, err);
        results.error = err instanceof Error ? err.message : "Call error";
      }

      // SMS with location
      try {
        console.log(`Sending SMS to ${contact.contact_name} at ${contact.phone_number}`);

        const smsFormData = new URLSearchParams();
        smsFormData.append("To", contact.phone_number);
        smsFormData.append("From", TWILIO_PHONE_NUMBER);
        smsFormData.append("Body", smsBody);

        const smsResponse = await fetch(`${twilioBaseUrl}/Messages.json`, {
          method: "POST",
          headers: {
            "Authorization": `Basic ${credentials}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: smsFormData.toString(),
        });

        const smsResult = await smsResponse.json();
        if (smsResponse.ok) {
          results.sms_success = true;
          results.sms_sid = smsResult.sid;
          console.log(`SMS sent to ${contact.contact_name}: ${smsResult.sid}`);
        } else {
          console.error(`SMS failed for ${contact.contact_name}:`, smsResult);
        }
      } catch (err) {
        console.error(`SMS error for ${contact.contact_name}:`, err);
      }

      return {
        contact_name: contact.contact_name,
        phone: contact.phone_number,
        success: results.call_success || results.sms_success,
        call_success: results.call_success,
        sms_success: results.sms_success,
        call_sid: results.call_sid,
        sms_sid: results.sms_sid,
        error: results.error,
      };
    });

    // Wait for all calls to be initiated
    const callResults = await Promise.all(callPromises);

    const successfulCalls = callResults.filter((r) => r.call_success).length;
    const successfulSMS = callResults.filter((r) => r.sms_success).length;
    const failedCalls = callResults.filter((r) => !r.call_success).length;

    console.log(`Emergency complete: ${successfulCalls} calls, ${successfulSMS} SMS sent`);

    // Update SOS alert with call status
    await supabase
      .from("sos_alerts")
      .update({
        message: `Emergency: ${successfulCalls} calls + ${successfulSMS} SMS sent to contacts. ${message || ""}`.trim(),
        webhook_sent: true,
      })
      .eq("id", sos_id);

    // Send webhook notification to WordPress admin with real-time coordinates
    const WEBSITE_WEBHOOK_URL = Deno.env.get("WEBSITE_WEBHOOK_URL");
    if (WEBSITE_WEBHOOK_URL) {
      try {
        // Fetch client profile for name/email
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, phone")
          .eq("user_id", user.id)
          .single();

        const googleMapsUrl = location
          ? `https://maps.google.com/?q=${location.lat},${location.lng}`
          : null;

        await fetch(WEBSITE_WEBHOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "sos_alert",
            sos_id,
            client_id: user.id,
            client_name: profile?.full_name || client_name || "Unknown",
            client_email: user.email,
            client_phone: profile?.phone || null,
            triggered_by: "client",
            location: location
              ? {
                  lat: location.lat,
                  lng: location.lng,
                  google_maps_url: googleMapsUrl,
                }
              : null,
            message: message || "Emergency SOS triggered",
            emergency_contacts_called: successfulCalls,
            call_results: callResults,
            triggered_at: new Date().toISOString(),
          }),
        });
        console.log("SOS webhook sent to admin successfully");
      } catch (webhookErr) {
        console.error("Failed to send SOS webhook to admin:", webhookErr);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        calls_made: successfulCalls,
        sms_sent: successfulSMS,
        calls_failed: failedCalls,
        results: callResults,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Emergency call error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
