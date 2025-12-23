import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface GuardCertification {
  id: string;
  guard_id: string;
  certification_name: string;
  certification_type: string;
  issuing_authority: string | null;
  certificate_number: string | null;
  issued_date: string | null;
  expiry_date: string | null;
  document_url: string | null;
  is_verified: boolean;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateCertificationData {
  certification_name: string;
  certification_type: string;
  issuing_authority?: string;
  certificate_number?: string;
  issued_date?: string;
  expiry_date?: string;
}

export function useGuardCertifications(guardId?: string) {
  const { user } = useAuth();
  const [certifications, setCertifications] = useState<GuardCertification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCertifications = useCallback(async () => {
    if (!guardId) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('guard_certifications')
      .select('*')
      .eq('guard_id', guardId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching certifications:', error);
    } else {
      setCertifications(data as GuardCertification[]);
    }
    setLoading(false);
  }, [guardId]);

  useEffect(() => {
    fetchCertifications();
  }, [fetchCertifications]);

  const addCertification = async (data: CreateCertificationData) => {
    if (!guardId) return { error: 'No guard ID' };

    const { data: newCert, error } = await supabase
      .from('guard_certifications')
      .insert({
        guard_id: guardId,
        ...data
      })
      .select()
      .single();

    if (error) {
      toast.error('Failed to add certification');
      return { error };
    }

    setCertifications(prev => [newCert as GuardCertification, ...prev]);
    toast.success('Certification added successfully');
    return { data: newCert };
  };

  const updateCertification = async (id: string, updates: Partial<CreateCertificationData>) => {
    const { error } = await supabase
      .from('guard_certifications')
      .update(updates)
      .eq('id', id);

    if (error) {
      toast.error('Failed to update certification');
      return { error };
    }

    await fetchCertifications();
    toast.success('Certification updated');
    return { data: true };
  };

  const deleteCertification = async (id: string) => {
    const { error } = await supabase
      .from('guard_certifications')
      .delete()
      .eq('id', id);

    if (error) {
      toast.error('Failed to delete certification');
      return { error };
    }

    setCertifications(prev => prev.filter(c => c.id !== id));
    toast.success('Certification deleted');
    return { data: true };
  };

  const uploadCertificateDocument = async (certId: string, file: File) => {
    if (!user) return { error: 'Not authenticated' };

    const fileExt = file.name.split('.').pop();
    const fileName = `${user.id}/cert-${certId}-${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('certifications')
      .upload(fileName, file);

    if (uploadError) {
      toast.error('Failed to upload document');
      return { error: uploadError };
    }

    const { error: updateError } = await supabase
      .from('guard_certifications')
      .update({ document_url: fileName })
      .eq('id', certId);

    if (updateError) {
      toast.error('Failed to update certification');
      return { error: updateError };
    }

    await fetchCertifications();
    toast.success('Document uploaded');
    return { data: fileName };
  };

  return {
    certifications,
    loading,
    addCertification,
    updateCertification,
    deleteCertification,
    uploadCertificateDocument,
    refetch: fetchCertifications
  };
}
