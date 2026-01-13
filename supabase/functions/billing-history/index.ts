import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[BILLING-HISTORY] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    logStep("Function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");
    logStep("Stripe key verified");

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");
    logStep("Authorization header found");

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    const user = userData.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
    
    // Find the Stripe customer
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    
    if (customers.data.length === 0) {
      logStep("No customer found, returning empty history");
      return new Response(JSON.stringify({ 
        payments: [], 
        invoices: [],
        subscriptions: []
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const customerId = customers.data[0].id;
    logStep("Found Stripe customer", { customerId });

    // Fetch payment intents (one-time payments)
    const paymentIntents = await stripe.paymentIntents.list({
      customer: customerId,
      limit: 50,
    });
    logStep("Fetched payment intents", { count: paymentIntents.data.length });

    // Fetch invoices (subscription payments)
    const invoices = await stripe.invoices.list({
      customer: customerId,
      limit: 50,
    });
    logStep("Fetched invoices", { count: invoices.data.length });

    // Fetch subscriptions
    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: "all",
      limit: 10,
    });
    logStep("Fetched subscriptions", { count: subscriptions.data.length });

    // Format payment intents
    const formattedPayments = paymentIntents.data.map((pi: {
      id: string;
      amount: number;
      currency: string;
      status: string;
      description: string | null;
      created: number;
      latest_charge: string | null;
    }) => ({
      id: pi.id,
      amount: pi.amount / 100,
      currency: pi.currency.toUpperCase(),
      status: pi.status,
      description: pi.description || "Payment",
      created: new Date(pi.created * 1000).toISOString(),
      receipt_url: null,
    }));

    // Format invoices
    const formattedInvoices = invoices.data.map((inv: {
      id: string;
      number: string | null;
      amount_paid: number | null;
      total: number;
      currency: string;
      status: string | null;
      lines: { data: Array<{ description: string | null }> };
      created: number;
      status_transitions: { paid_at: number | null } | null;
      invoice_pdf: string | null;
      hosted_invoice_url: string | null;
    }) => ({
      id: inv.id,
      number: inv.number,
      amount: (inv.amount_paid || inv.total) / 100,
      currency: inv.currency.toUpperCase(),
      status: inv.status,
      description: inv.lines.data[0]?.description || "Invoice",
      created: new Date(inv.created * 1000).toISOString(),
      paid_at: inv.status_transitions?.paid_at 
        ? new Date(inv.status_transitions.paid_at * 1000).toISOString() 
        : null,
      invoice_pdf: inv.invoice_pdf,
      hosted_invoice_url: inv.hosted_invoice_url,
    }));

    // Format subscriptions
    const formattedSubscriptions = await Promise.all(subscriptions.data.map(async (sub: {
      id: string;
      status: string;
      items: { data: Array<{ price: { product: string; unit_amount: number | null; currency: string; recurring: { interval: string } | null } }> };
      current_period_start: number;
      current_period_end: number;
      canceled_at: number | null;
      created: number;
    }) => {
      const product = await stripe.products.retrieve(sub.items.data[0].price.product as string);
      return {
        id: sub.id,
        status: sub.status,
        plan_name: product.name,
        amount: (sub.items.data[0].price.unit_amount || 0) / 100,
        currency: sub.items.data[0].price.currency.toUpperCase(),
        interval: sub.items.data[0].price.recurring?.interval,
        current_period_start: new Date(sub.current_period_start * 1000).toISOString(),
        current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
        canceled_at: sub.canceled_at ? new Date(sub.canceled_at * 1000).toISOString() : null,
        created: new Date(sub.created * 1000).toISOString(),
      };
    }));

    logStep("Successfully formatted billing history");

    return new Response(JSON.stringify({
      payments: formattedPayments,
      invoices: formattedInvoices,
      subscriptions: formattedSubscriptions,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in billing-history", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
