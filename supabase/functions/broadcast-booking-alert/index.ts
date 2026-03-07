import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import webpush from "https://esm.sh/web-push@3.6.7";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface BookingDetails {
  bookingId: string;
  serviceType: string;
  locationAddress: string;
  scheduledDate: string;
  startTime: string;
  durationHours: number;
  totalAmount: number;
  clientId: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY')!;
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { 
      bookingId, 
      serviceType, 
      locationAddress, 
      scheduledDate, 
      startTime, 
      durationHours, 
      totalAmount,
      clientId 
    }: BookingDetails = await req.json();

    console.log('Broadcasting booking alert for booking:', bookingId);

    // Fetch all guards (active or not - they should all be notified)
    const { data: guards, error: guardsError } = await supabase
      .from('guards')
      .select('id, user_id, full_name');

    if (guardsError) {
      console.error('Error fetching guards:', guardsError);
      throw guardsError;
    }

    if (!guards || guards.length === 0) {
      console.log('No guards found to notify');
      return new Response(
        JSON.stringify({ success: true, message: 'No guards to notify' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Found ${guards.length} guards to notify`);

    // Configure web-push
    webpush.setVapidDetails(
      'mailto:support@getaguard.com',
      vapidPublicKey,
      vapidPrivateKey
    );

    // Get all guard user_ids
    const guardUserIds = guards.map(g => g.user_id);

    // Create in-app alerts for all guards
    const alertInserts = guardUserIds.map(userId => ({
      user_id: userId,
      booking_id: bookingId,
      type: 'warning',
      title: '🚨 New Booking Available!',
      message: `${serviceType} security job available for ${scheduledDate} at ${startTime}. $${totalAmount} for ${durationHours}h. Tap to claim!`
    }));

    const { error: alertsError } = await supabase
      .from('alerts')
      .insert(alertInserts);

    if (alertsError) {
      console.error('Error creating alerts:', alertsError);
    } else {
      console.log(`Created ${alertInserts.length} in-app alerts`);
    }

    // Fetch push subscriptions for all guards
    const { data: subscriptions, error: subsError } = await supabase
      .from('push_subscriptions')
      .select('*')
      .in('user_id', guardUserIds);

    if (subsError) {
      console.error('Error fetching subscriptions:', subsError);
    }

    // Send push notifications
    let successCount = 0;
    let failCount = 0;

    if (subscriptions && subscriptions.length > 0) {
      const notification = {
        title: '🚨 New Booking Available!',
        body: `${serviceType} security - $${totalAmount} for ${durationHours}h in ${locationAddress.split(',')[0]}`,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: 'booking-broadcast',
        requireInteraction: true,
        data: {
          bookingId,
          type: 'booking_broadcast',
          url: '/guard'
        }
      };

      const pushPromises = subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh,
                auth: sub.auth
              }
            },
            JSON.stringify(notification)
          );
          successCount++;
          return { success: true };
        } catch (error: any) {
          console.error(`Push failed for user ${sub.user_id}:`, error.message);
          failCount++;
          
          // Remove invalid subscriptions (410 Gone or 404 Not Found)
          if (error.statusCode === 410 || error.statusCode === 404) {
            await supabase
              .from('push_subscriptions')
              .delete()
              .eq('id', sub.id);
            console.log(`Removed stale subscription for user ${sub.user_id}`);
          }
          
          return { success: false, error: error.message };
        }
      });

      await Promise.all(pushPromises);
      console.log(`Push notifications: ${successCount} sent, ${failCount} failed`);
    } else {
      console.log('No push subscriptions found for guards');
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        guardsNotified: guards.length,
        pushSent: successCount,
        pushFailed: failCount
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Broadcast alert error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
