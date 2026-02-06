import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[VERIFY-PAYMENT] ${step}${detailsStr}`);
};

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
    
    const { bookingId } = await req.json();
    if (!bookingId) {
      throw new Error("Booking ID is required");
    }

    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data } = await supabaseClient.auth.getUser(token);
    const user = data.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Get the booking
    const { data: booking, error: bookingError } = await supabaseAdmin
      .from('bookings')
      .select('*, guard:guards(user_id, full_name)')
      .eq('id', bookingId)
      .eq('client_id', user.id)
      .single();

    if (bookingError || !booking) {
      throw new Error("Booking not found");
    }

    if (!booking.payment_intent_id) {
      throw new Error("No payment session found for this booking");
    }

    logStep("Booking found", { bookingId, sessionId: booking.payment_intent_id });

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", { 
      apiVersion: "2025-08-27.basil" 
    });

    // Retrieve the checkout session
    const session = await stripe.checkout.sessions.retrieve(booking.payment_intent_id);
    logStep("Session retrieved", { status: session.payment_status });

    if (session.payment_status === 'paid') {
      // Update booking to confirmed
      await supabaseAdmin
        .from('bookings')
        .update({ 
          status: 'confirmed',
          payment_status: 'paid'
        })
        .eq('id', bookingId);

      // Create success alert for client
      await supabaseAdmin.from('alerts').insert({
        user_id: user.id,
        booking_id: bookingId,
        type: 'success',
        title: 'Booking Confirmed! 🎉',
        message: `Your payment was successful. Your ${booking.service_type} security is confirmed for ${booking.scheduled_date}.`
      });

      // Notify the guard
      if (booking.guard?.user_id) {
        await supabaseAdmin.from('alerts').insert({
          user_id: booking.guard.user_id,
          booking_id: bookingId,
          type: 'success',
          title: 'Booking Confirmed',
          message: `The client has completed payment. Your ${booking.service_type} job is confirmed for ${booking.scheduled_date}.`
        });

        // Send push notification to guard
        try {
          await supabaseClient.functions.invoke('send-push-notification', {
            body: {
              user_ids: [booking.guard.user_id],
              payload: {
                title: '✅ Booking Confirmed',
                body: `Payment received! Job confirmed for ${booking.scheduled_date}`,
                tag: 'booking-paid',
                data: { bookingId, type: 'booking_paid' }
              }
            }
          });
        } catch (pushErr) {
          console.log('Push notification failed:', pushErr);
        }
      }

      logStep("Booking confirmed", { bookingId });

      return new Response(JSON.stringify({ 
        verified: true, 
        status: 'confirmed',
        message: 'Payment verified and booking confirmed'
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    } else {
      logStep("Payment not completed", { status: session.payment_status });
      return new Response(JSON.stringify({ 
        verified: false, 
        status: session.payment_status,
        message: 'Payment not yet completed'
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
