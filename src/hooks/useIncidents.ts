import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { notifyIncident } from '@/lib/pushNotifications';

interface IncidentData {
  incident_type: string;
  severity: string;
  title: string;
  description: string;
  location_description?: string;
  lat?: number;
  lng?: number;
  booking_id?: string;
  shift_id?: string;
}

export function useIncidents(guardId: string | null) {
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Upload photo to storage
  const uploadPhoto = async (file: File): Promise<string | null> => {
    if (!guardId) return null;

    const fileExt = file.name.split('.').pop();
    const fileName = `${guardId}/${Date.now()}.${fileExt}`;

    const { data, error } = await supabase.storage
      .from('incidents')
      .upload(fileName, file);

    if (error) {
      console.error('Upload error:', error);
      return null;
    }

    const { data: urlData } = supabase.storage
      .from('incidents')
      .getPublicUrl(data.path);

    return urlData.publicUrl;
  };

  // Submit incident with photos
  const submitIncident = async (
    incidentData: IncidentData,
    photos: File[]
  ) => {
    if (!guardId) {
      toast.error('Guard profile not found');
      return null;
    }

    setSubmitting(true);
    setUploading(true);

    try {
      // Upload photos
      const photoUrls: string[] = [];
      for (const photo of photos) {
        const url = await uploadPhoto(photo);
        if (url) photoUrls.push(url);
      }
      setUploading(false);

      // Insert incident
      const { data, error } = await supabase
        .from('incidents')
        .insert({
          guard_id: guardId,
          ...incidentData,
          photo_urls: photoUrls,
        })
        .select()
        .single();

      if (error) throw error;

      // Create alert for client if booking exists
      if (incidentData.booking_id) {
        const { data: booking } = await supabase
          .from('bookings')
          .select('client_id')
          .eq('id', incidentData.booking_id)
          .single();

        if (booking) {
          await supabase.from('alerts').insert({
            user_id: booking.client_id,
            booking_id: incidentData.booking_id,
            type: incidentData.severity === 'critical' ? 'error' : 'warning',
            title: `Incident Reported: ${incidentData.title}`,
            message: incidentData.description.slice(0, 200),
          });

          // Send push notification to client
          await notifyIncident(
            booking.client_id,
            incidentData.title,
            incidentData.severity
          );
        }
      }

      toast.success('Incident reported successfully');
      return data;
    } catch (error) {
      console.error('Error submitting incident:', error);
      toast.error('Failed to submit incident');
      return null;
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  };

  return {
    uploadPhoto,
    submitIncident,
    uploading,
    submitting,
  };
}
