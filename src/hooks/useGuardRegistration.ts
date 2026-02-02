import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface GuardRegistrationData {
  id?: string;
  guard_id: string;
  
  // Personal Information
  fathers_spouse_name?: string;
  date_of_birth?: string;
  gender?: 'male' | 'female' | 'other';
  current_address?: string;
  city?: string;
  province?: string;
  postal_code?: string;
  
  // Identification Details
  gov_id_type?: 'pr' | 'work_permit' | 'study_permit' | 'citizen';
  gov_id_number?: string;
  gov_id_expiry?: string;
  
  // Security License Details
  security_license_number?: string;
  security_license_expiry?: string;
  has_first_aid_cpr?: boolean;
  first_aid_cpr_expiry?: string;
  
  // Additional Certifications
  has_smart_serve?: boolean;
  has_whmis?: boolean;
  has_use_of_force?: boolean;
  has_fire_watch?: boolean;
  other_certifications?: string;
  
  // Work Eligibility
  sin_last_three?: string;
  legally_allowed_to_work?: boolean;
  
  // Availability
  preferred_shift?: 'day' | 'night' | 'both';
  available_days?: 'weekdays' | 'weekends' | 'all';
  can_do_mobile_patrol?: boolean;
  
  // Experience
  previous_company_name?: string;
  total_experience_months?: number;
  sites_worked?: string[];
  
  // Emergency Contact
  emergency_contact_name?: string;
  emergency_contact_relationship?: string;
  emergency_contact_phone?: string;
  
  // Registration Status
  registration_completed?: boolean;
  declaration_signed?: boolean;
  declaration_signed_at?: string;
}

export function useGuardRegistration(guardId?: string) {
  const { user } = useAuth();
  const [registration, setRegistration] = useState<GuardRegistrationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchRegistration = useCallback(async () => {
    if (!guardId) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('guard_registration_details')
      .select('*')
      .eq('guard_id', guardId)
      .maybeSingle();

    if (error) {
      console.error('Error fetching registration:', error);
    } else {
      setRegistration(data as GuardRegistrationData | null);
    }
    setLoading(false);
  }, [guardId]);

  useEffect(() => {
    fetchRegistration();
  }, [fetchRegistration]);

  const initializeRegistration = async () => {
    if (!guardId) return { error: 'No guard ID' };

    const { data, error } = await supabase
      .from('guard_registration_details')
      .insert({ guard_id: guardId })
      .select()
      .single();

    if (error) {
      // Check if it already exists
      if (error.code === '23505') {
        await fetchRegistration();
        return { data: registration };
      }
      toast.error('Failed to initialize registration');
      return { error };
    }

    setRegistration(data as GuardRegistrationData);
    return { data };
  };

  const saveRegistration = async (data: Partial<GuardRegistrationData>) => {
    if (!guardId) return { error: 'No guard ID' };
    
    setSaving(true);

    // If no registration exists, create one
    if (!registration) {
      const { error: initError } = await initializeRegistration();
      if (initError) {
        setSaving(false);
        return { error: initError };
      }
    }

    const { error } = await supabase
      .from('guard_registration_details')
      .update(data)
      .eq('guard_id', guardId);

    if (error) {
      toast.error('Failed to save registration');
      setSaving(false);
      return { error };
    }

    await fetchRegistration();
    setSaving(false);
    return { data: true };
  };

  const completeRegistration = async (data: Partial<GuardRegistrationData>) => {
    if (!guardId) return { error: 'No guard ID' };

    setSaving(true);

    const { error } = await supabase
      .from('guard_registration_details')
      .update({
        ...data,
        registration_completed: true,
        declaration_signed: true,
        declaration_signed_at: new Date().toISOString()
      })
      .eq('guard_id', guardId);

    if (error) {
      toast.error('Failed to complete registration');
      setSaving(false);
      return { error };
    }

    await fetchRegistration();
    toast.success('Registration completed successfully!');
    setSaving(false);
    return { data: true };
  };

  return {
    registration,
    loading,
    saving,
    initializeRegistration,
    saveRegistration,
    completeRegistration,
    refetch: fetchRegistration
  };
}
