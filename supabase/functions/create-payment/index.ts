import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CREATE-PAYMENT] ${step}${detailsStr}`);
};

// Guard booking hourly rate price ID
const GUARD_BOOKING_PRICE_ID = "price_1SoPlb31UdOmlBnfbZPlc2m0";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? ""
  );

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  try {
    logStep("Function started");
    
    const { bookingId, hours, numGuards } = await req.json();
    if (!bookingId || !hours || !numGuards) {
      throw new Error("Booking ID, hours, and number of guards are required");
    }
    logStep("Booking details received", { bookingId, hours, numGuards });

    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data } = await supabaseClient.auth.getUser(token);
    const user = data.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Verify booking exists and is awaiting payment
    const { data: booking, error: bookingError } = await supabaseAdmin
      .from('bookings')
      .select('*')
      .eq('id', bookingId)
      .eq('client_id', user.id)
      .eq('status', 'awaiting_payment')
      .single();

    if (bookingError || !booking) {
      throw new Error("Booking not found or not awaiting payment");
    }
    logStep("Booking verified", { bookingId, status: booking.status });

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", { 
      apiVersion: "2025-08-27.basil" 
    });

    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    let customerId;
    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
      logStep("Existing customer found", { customerId });
    }

    // Calculate total quantity (hours * guards)
    const quantity = hours * numGuards;

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId ? undefined : user.email,
      line_items: [
        {
          price: GUARD_BOOKING_PRICE_ID,
          quantity: quantity,
        },
      ],
      mode: "payment",
      success_url: `${req.headers.get("origin")}/client?payment=success&booking=${bookingId}`,
      cancel_url: `${req.headers.get("origin")}/client?payment=canceled`,
      metadata: {
        booking_id: bookingId,
        user_id: user.id,
      },
      // Enable automatic confirmation of payment
      payment_intent_data: {
        metadata: {
          booking_id: bookingId,
          user_id: user.id,
        }
      }
    });

    logStep("Payment session created", { sessionId: session.id });

    // Update booking with payment intent info (optional tracking)
    await supabaseAdmin
      .from('bookings')
      .update({ 
        payment_intent_id: session.id,
        payment_status: 'pending'
      })
      .eq('id', bookingId);

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
