import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { phone, otp_code } = await req.json();

    if (!phone || !otp_code) {
      return new Response(
        JSON.stringify({ error: "Phone number and OTP code are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const normalizedPhone = phone.replace(/\s+/g, "").replace(/^(\d)/, "+$1");

    if (!/^\d{6}$/.test(otp_code)) {
      return new Response(
        JSON.stringify({ error: "OTP must be a 6-digit code" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Look up the OTP code
    const { data: otpRecord, error: otpError } = await supabase
      .from("phone_otp_codes")
      .select("*")
      .eq("phone", normalizedPhone)
      .eq("otp_code", otp_code)
      .eq("used", false)
      .gte("expires_at", new Date().toISOString())
      .maybeSingle();

    if (otpError) {
      console.error("OTP lookup error:", otpError);
      return new Response(
        JSON.stringify({ error: "Failed to verify OTP" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!otpRecord) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired OTP code. Please request a new one." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Mark OTP as used
    await supabase
      .from("phone_otp_codes")
      .update({ used: true })
      .eq("id", otpRecord.id);

    // Look up user by phone
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("user_id")
      .eq("phone", normalizedPhone)
      .single();

    if (profileError || !profile) {
      return new Response(
        JSON.stringify({ error: "User account not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get user's email from auth
    const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(
      profile.user_id
    );

    if (authError || !authUser?.user?.email) {
      console.error("Auth user lookup error:", authError);
      return new Response(
        JSON.stringify({ error: "Failed to retrieve user account" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Generate a magic link for the user (this creates a valid session token)
    const { data: linkData, error: linkError } = await supabase.auth.admin.generateLink({
      type: "magiclink",
      email: authUser.user.email,
      options: {
        redirectTo: `${req.headers.get("origin") || "https://get-a-guards.lovable.app"}/`,
      },
    });

    if (linkError || !linkData) {
      console.error("Magic link generation error:", linkError);
      return new Response(
        JSON.stringify({ error: "Failed to create login session" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Extract the token_hash and type from the generated link properties
    const tokenHash = linkData.properties?.hashed_token;
    const email = authUser.user.email;

    if (!tokenHash) {
      console.error("No token hash in link data:", JSON.stringify(linkData));
      return new Response(
        JSON.stringify({ error: "Failed to generate authentication token" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Clean up expired OTP codes
    await supabase.rpc("cleanup_expired_otp_codes");

    return new Response(
      JSON.stringify({
        success: true,
        token_hash: tokenHash,
        email: email,
        type: "magiclink",
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
