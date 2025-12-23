import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Authenticate the request
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify the user and check admin role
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

    // Check if user has admin role
    const { data: roleData, error: roleError } = await authClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .single();

    if (roleError || !roleData) {
      console.log("User is not admin:", user.id);
      return new Response(
        JSON.stringify({ error: "Forbidden: Admin access required" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Admin user authenticated:", user.id);

    // Use service role client for data operations
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Fetch recent data for analysis
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    
    // Get recent guard locations
    const { data: locations } = await supabase
      .from("guard_locations")
      .select("*, guards(full_name)")
      .gte("recorded_at", oneHourAgo);

    // Get recent shifts
    const { data: shifts } = await supabase
      .from("shifts")
      .select("*, guards(full_name), bookings(location_address)")
      .eq("status", "active");

    // Get active bookings
    const { data: bookings } = await supabase
      .from("bookings")
      .select("*")
      .eq("status", "in_progress");

    // Prepare data summary for AI analysis
    const dataSummary = {
      activeGuards: shifts?.length || 0,
      locationUpdates: locations?.length || 0,
      activeBookings: bookings?.length || 0,
      shifts: shifts?.map(s => ({
        guardName: s.guards?.full_name,
        checkInTime: s.check_in_time,
        location: s.bookings?.location_address
      })),
      recentLocations: locations?.slice(-20).map(l => ({
        guardId: l.guard_id,
        lat: l.lat,
        lng: l.lng,
        time: l.recorded_at
      }))
    };

    // Call Lovable AI for anomaly detection
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are a security operations AI assistant analyzing guard activity data for anomalies. 
            Analyze the provided data and identify potential security concerns like:
            - Guards not updating location for extended periods
            - Unusual location patterns
            - Missing check-ins
            - Guards outside expected areas
            
            Return a JSON array of anomalies found. Each anomaly should have:
            - alert_type: string (location_gap, unusual_pattern, missing_checkin, out_of_bounds)
            - description: string (human readable description)
            - severity: string (low, medium, high, critical)
            - guard_id: string (if applicable)
            - confidence: number (0-1)
            
            If no anomalies found, return an empty array [].
            Only return valid JSON, no markdown.`
          },
          {
            role: "user",
            content: `Analyze this security data for anomalies:\n${JSON.stringify(dataSummary, null, 2)}`
          }
        ],
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded" }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required" }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const content = aiData.choices?.[0]?.message?.content || "[]";
    
    // Parse AI response
    let anomalies = [];
    try {
      anomalies = JSON.parse(content);
    } catch {
      console.log("Could not parse AI response:", content);
      anomalies = [];
    }

    // Store anomalies in database
    if (anomalies.length > 0) {
      const alertsToInsert = anomalies.map((a: any) => ({
        alert_type: a.alert_type || "unknown",
        description: a.description || "Anomaly detected",
        severity: a.severity || "medium",
        guard_id: a.guard_id || null,
        ai_confidence: a.confidence || 0.5,
        status: "new"
      }));

      const { error: insertError } = await supabase
        .from("anomaly_alerts")
        .insert(alertsToInsert);

      if (insertError) {
        console.error("Error inserting anomalies:", insertError);
      }
    }

    return new Response(JSON.stringify({ 
      success: true, 
      anomaliesFound: anomalies.length,
      anomalies 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Anomaly analysis error:", error);
    return new Response(JSON.stringify({ 
      error: error instanceof Error ? error.message : "Unknown error" 
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
