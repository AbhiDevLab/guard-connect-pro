import { supabase } from '@/integrations/supabase/client';

interface NotificationPayload {
  title: string;
  body: string;
  tag?: string;
  data?: Record<string, unknown>;
}

export async function sendPushNotification(
  userIds: string[],
  payload: NotificationPayload
): Promise<{ sent: number; failed: number } | null> {
  try {
    const { data, error } = await supabase.functions.invoke('send-push-notification', {
      body: {
        user_ids: userIds,
        payload
      }
    });

    if (error) {
      console.error('Error sending push notification:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error invoking push notification function:', error);
    return null;
  }
}

export async function notifySOS(
  clientUserId: string,
  guardName: string,
  location?: { lat: number; lng: number }
) {
  return sendPushNotification([clientUserId], {
    title: '🚨 SOS Emergency Alert!',
    body: `${guardName} has triggered an SOS alert${location ? ' - View location' : ''}`,
    tag: 'sos',
    data: {
      type: 'sos',
      guardName,
      location
    }
  });
}

export async function notifyBookingUpdate(
  userId: string,
  bookingStatus: string,
  serviceName: string
) {
  const statusMessages: Record<string, string> = {
    confirmed: `Your ${serviceName} booking has been confirmed`,
    in_progress: `Your ${serviceName} service has started`,
    completed: `Your ${serviceName} service has been completed`,
    cancelled: `Your ${serviceName} booking has been cancelled`
  };

  return sendPushNotification([userId], {
    title: '📋 Booking Update',
    body: statusMessages[bookingStatus] || `Booking status updated to ${bookingStatus}`,
    tag: 'booking',
    data: {
      type: 'booking',
      status: bookingStatus
    }
  });
}

export async function notifyIncident(
  clientUserId: string,
  incidentTitle: string,
  severity: string
) {
  const severityEmoji = severity === 'high' ? '🔴' : severity === 'medium' ? '🟡' : '🟢';
  
  return sendPushNotification([clientUserId], {
    title: `${severityEmoji} Incident Reported`,
    body: incidentTitle,
    tag: 'incident',
    data: {
      type: 'incident',
      severity
    }
  });
}
