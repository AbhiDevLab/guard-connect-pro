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

// Fields that exist in the guard_registration_details table
const DATABASE_FIELDS = [
  'fathers_spouse_name', 'date_of_birth', 'gender',
  'current_address', 'city', 'province', 'postal_code',
  'gov_id_type', 'gov_id_number', 'gov_id_expiry',
  'security_license_number', 'security_license_expiry',
  'has_first_aid_cpr', 'first_aid_cpr_expiry',
  'has_smart_serve', 'has_whmis', 'has_use_of_force', 'has_fire_watch',
  'other_certifications', 'sin_last_three', 'legally_allowed_to_work',
  'preferred_shift', 'available_days', 'can_do_mobile_patrol',
  'previous_company_name', 'total_experience_months', 'sites_worked',
  'emergency_contact_name', 'emergency_contact_relationship',
  'emergency_contact_phone', 'registration_completed',
  'declaration_signed', 'declaration_signed_at'
];

// Date fields that must be null instead of empty string
const DATE_FIELDS = [
  'date_of_birth', 'gov_id_expiry', 'security_license_expiry',
  'first_aid_cpr_expiry', 'declaration_signed_at'
];

// Enum fields that must be null instead of empty string
const ENUM_FIELDS = ['gender', 'gov_id_type', 'preferred_shift', 'available_days'];

// Filter form data to only include fields that exist in the database
// and convert empty strings to null for date/enum columns
const filterForDatabase = (data: Record<string, any>): Record<string, any> => {
  return Object.fromEntries(
    Object.entries(data)
      .filter(([key]) => DATABASE_FIELDS.includes(key))
      .map(([key, value]) => {
        // Convert empty strings to null for date and enum fields
        if ((DATE_FIELDS.includes(key) || ENUM_FIELDS.includes(key)) && value === '') {
          return [key, null];
        }
        return [key, value];
      })
  );
};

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

    // Filter data to only include database-valid fields
    const filteredData = filterForDatabase(data);

    const { error } = await supabase
      .from('guard_registration_details')
      .update(filteredData)
      .eq('guard_id', guardId);

    if (error) {
      toast.error('Failed to save registration');
      setSaving(false);
      return { error };
    }

    // Update phone in guards table if provided (phone comes from form but stored in guards table)
    const formData = data as Record<string, any>;
    if (formData.phone) {
      await supabase
        .from('guards')
        .update({ phone: formData.phone })
        .eq('id', guardId);
    }

    await fetchRegistration();
    setSaving(false);
    return { data: true };
  };

  const completeRegistration = async (data: Partial<GuardRegistrationData> & { phone?: string }): Promise<{ data?: true; error?: any; pdfUrl?: string }> => {
    if (!guardId) return { error: 'No guard ID' };

    setSaving(true);

    // Filter data and add completion fields
    const filteredData = filterForDatabase(data);
    const updateData = {
      ...filteredData,
      registration_completed: true,
      declaration_signed: true,
      declaration_signed_at: new Date().toISOString()
    };

    const { error } = await supabase
      .from('guard_registration_details')
      .update(updateData)
      .eq('guard_id', guardId);

    if (error) {
      toast.error('Failed to complete registration');
      setSaving(false);
      return { error };
    }

    // Update phone in guards table if provided
    if (data.phone) {
      await supabase
        .from('guards')
        .update({ phone: data.phone })
        .eq('id', guardId);
    }

    await fetchRegistration();
    toast.success('Registration completed successfully!');

    // Generate PDF and notify admin (non-blocking)
    let pdfUrl: string | undefined;
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (token) {
        const response = await supabase.functions.invoke('generate-registration-pdf', {
          body: { guard_id: guardId },
        });
        if (response.data?.pdf_url) {
          pdfUrl = response.data.pdf_url;
        }
      }
    } catch (pdfError) {
      console.error('PDF generation error (non-blocking):', pdfError);
    }

    setSaving(false);
    return { data: true, pdfUrl };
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
