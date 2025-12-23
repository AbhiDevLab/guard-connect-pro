import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface GuardVerification {
  id: string;
  guard_id: string;
  status: 'pending' | 'in_review' | 'approved' | 'rejected';
  background_check_status: string;
  background_check_completed_at: string | null;
  identity_verified: boolean;
  identity_document_url: string | null;
  address_verified: boolean;
  address_document_url: string | null;
  rejection_reason: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export function useGuardVerification(guardId?: string) {
  const { user } = useAuth();
  const [verification, setVerification] = useState<GuardVerification | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchVerification = useCallback(async () => {
    if (!guardId) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('guard_verifications')
      .select('*')
      .eq('guard_id', guardId)
      .maybeSingle();

    if (error) {
      console.error('Error fetching verification:', error);
    } else {
      setVerification(data as GuardVerification | null);
    }
    setLoading(false);
  }, [guardId]);

  useEffect(() => {
    fetchVerification();
  }, [fetchVerification]);

  const initializeVerification = async () => {
    if (!guardId) return { error: 'No guard ID' };

    const { data, error } = await supabase
      .from('guard_verifications')
      .insert({ guard_id: guardId })
      .select()
      .single();

    if (error) {
      toast.error('Failed to initialize verification');
      return { error };
    }

    setVerification(data as GuardVerification);
    toast.success('Verification process started');
    return { data };
  };

  const uploadDocument = async (file: File, type: 'identity' | 'address') => {
    if (!user || !guardId) return { error: 'Not authenticated' };

    const fileExt = file.name.split('.').pop();
    const fileName = `${user.id}/${type}-${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('certifications')
      .upload(fileName, file);

    if (uploadError) {
      toast.error('Failed to upload document');
      return { error: uploadError };
    }

    const { data: { publicUrl } } = supabase.storage
      .from('certifications')
      .getPublicUrl(fileName);

    const updateField = type === 'identity' ? 'identity_document_url' : 'address_document_url';
    
    const { error: updateError } = await supabase
      .from('guard_verifications')
      .update({ 
        [updateField]: fileName,
        status: 'in_review' 
      })
      .eq('guard_id', guardId);

    if (updateError) {
      toast.error('Failed to update verification');
      return { error: updateError };
    }

    await fetchVerification();
    toast.success('Document uploaded successfully');
    return { data: fileName };
  };

  const requestBackgroundCheck = async () => {
    if (!guardId) return { error: 'No guard ID' };

    const { error } = await supabase
      .from('guard_verifications')
      .update({ 
        background_check_status: 'requested',
        status: 'in_review'
      })
      .eq('guard_id', guardId);

    if (error) {
      toast.error('Failed to request background check');
      return { error };
    }

    await fetchVerification();
    toast.success('Background check requested');
    return { data: true };
  };

  return {
    verification,
    loading,
    initializeVerification,
    uploadDocument,
    requestBackgroundCheck,
    refetch: fetchVerification
  };
}
