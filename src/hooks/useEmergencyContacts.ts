import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface EmergencyContact {
  id: string;
  client_id: string;
  contact_name: string;
  phone_number: string;
  priority: number;
  created_at: string;
  updated_at: string;
}

export function useEmergencyContacts() {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchContacts = useCallback(async () => {
    if (!user) {
      setContacts([]);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('emergency_contacts')
        .select('*')
        .eq('client_id', user.id)
        .order('priority', { ascending: true });

      if (error) throw error;
      setContacts(data || []);
    } catch (error) {
      console.error('Error fetching emergency contacts:', error);
      toast.error('Failed to load emergency contacts');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  const saveContact = async (contactName: string, phoneNumber: string, priority: number) => {
    if (!user) {
      toast.error('You must be logged in');
      return false;
    }

    setSaving(true);
    try {
      const existingContact = contacts.find(c => c.priority === priority);

      if (existingContact) {
        // Update existing contact
        const { error } = await supabase
          .from('emergency_contacts')
          .update({
            contact_name: contactName,
            phone_number: phoneNumber,
          })
          .eq('id', existingContact.id);

        if (error) throw error;
        toast.success(`Emergency contact ${priority} updated`);
      } else {
        // Insert new contact
        const { error } = await supabase
          .from('emergency_contacts')
          .insert({
            client_id: user.id,
            contact_name: contactName,
            phone_number: phoneNumber,
            priority,
          });

        if (error) throw error;
        toast.success(`Emergency contact ${priority} added`);
      }

      await fetchContacts();
      return true;
    } catch (error) {
      console.error('Error saving emergency contact:', error);
      toast.error('Failed to save emergency contact');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const deleteContact = async (id: string) => {
    if (!user) return false;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('emergency_contacts')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('Emergency contact removed');
      await fetchContacts();
      return true;
    } catch (error) {
      console.error('Error deleting emergency contact:', error);
      toast.error('Failed to remove emergency contact');
      return false;
    } finally {
      setSaving(false);
    }
  };

  return {
    contacts,
    loading,
    saving,
    saveContact,
    deleteContact,
    refetch: fetchContacts,
  };
}
