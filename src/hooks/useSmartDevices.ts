import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export type DeviceType = 'siren' | 'camera' | 'light';
export type DeviceBrand = 'gsm_call' | 'ifttt' | 'home_assistant' | 'other';

export interface SmartDevice {
  id: string;
  client_id: string;
  device_type: DeviceType;
  device_brand: string;
  device_name: string;
  webhook_url: string | null;
  phone_number: string | null;
  is_enabled: boolean;
  last_triggered_at: string | null;
  created_at: string;
  updated_at: string;
}

interface CreateDeviceInput {
  device_type: DeviceType;
  device_brand: DeviceBrand;
  device_name: string;
  webhook_url?: string;
  phone_number?: string;
}

// Basic E.164 validation: + followed by 8-15 digits
const PHONE_E164 = /^\+[1-9]\d{7,14}$/;

export function useSmartDevices() {
  const { user } = useAuth();
  const [devices, setDevices] = useState<SmartDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);

  const fetchDevices = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('client_smart_devices')
        .select('*')
        .eq('client_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDevices((data || []) as unknown as SmartDevice[]);
    } catch (error) {
      console.error('Error fetching devices:', error);
      toast.error('Failed to load smart devices');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchDevices();
  }, [fetchDevices]);

  const addDevice = async (input: CreateDeviceInput) => {
    if (!user) {
      toast.error('Please log in to add devices');
      return null;
    }

    const isGsm = input.device_brand === 'gsm_call';

    if (isGsm) {
      if (!input.phone_number || !PHONE_E164.test(input.phone_number.trim())) {
        toast.error('Enter the SIM phone number in E.164 format (e.g. +14155551234 for US or +919876543210 for India)');
        return null;
      }
    } else {
      if (!input.webhook_url) {
        toast.error('Webhook URL is required');
        return null;
      }
      try {
        new URL(input.webhook_url);
      } catch {
        toast.error('Please enter a valid webhook URL');
        return null;
      }
    }

    setSaving(true);
    try {
      const { data, error } = await supabase
        .from('client_smart_devices')
        .insert({
          client_id: user.id,
          device_type: input.device_type,
          device_brand: input.device_brand,
          device_name: input.device_name,
          webhook_url: isGsm ? null : input.webhook_url!,
          phone_number: isGsm ? input.phone_number!.trim() : null,
        } as any)
        .select()
        .single();

      if (error) throw error;

      setDevices((prev) => [data as unknown as SmartDevice, ...prev]);
      toast.success('Device added successfully');
      return data;
    } catch (error: unknown) {
      console.error('Error adding device:', error);
      const message = error instanceof Error ? error.message : 'Failed to add device';
      toast.error(message);
      return null;
    } finally {
      setSaving(false);
    }
  };

  const updateDevice = async (id: string, updates: Partial<SmartDevice>) => {
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from('client_smart_devices')
        .update(updates as any)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      setDevices((prev) =>
        prev.map((d) => (d.id === id ? (data as unknown as SmartDevice) : d))
      );
      toast.success('Device updated');
      return data;
    } catch (error: unknown) {
      console.error('Error updating device:', error);
      const message = error instanceof Error ? error.message : 'Failed to update device';
      toast.error(message);
      return null;
    } finally {
      setSaving(false);
    }
  };

  const deleteDevice = async (id: string) => {
    try {
      const { error } = await supabase
        .from('client_smart_devices')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setDevices((prev) => prev.filter((d) => d.id !== id));
      toast.success('Device removed');
      return true;
    } catch (error: unknown) {
      console.error('Error deleting device:', error);
      const message = error instanceof Error ? error.message : 'Failed to remove device';
      toast.error(message);
      return false;
    }
  };

  const toggleDevice = async (id: string, enabled: boolean) => {
    return updateDevice(id, { is_enabled: enabled });
  };

  const testDevice = async (id: string) => {
    if (!user) return false;

    setTesting(id);
    try {
      const { data, error } = await supabase.functions.invoke('trigger-smart-siren', {
        body: {
          client_id: user.id,
          device_id: id,
          action: 'start',
        },
      });

      if (error) throw error;

      if (data?.triggered > 0) {
        toast.success('Siren test triggered!', {
          description: 'Your siren should activate now.',
        });
      } else {
        toast.warning('No response from siren', {
          description: 'Check the phone number / webhook URL and that the device is enabled.',
        });
      }

      return true;
    } catch (error: unknown) {
      console.error('Error testing device:', error);
      const message = error instanceof Error ? error.message : 'Test failed';
      toast.error('Siren test failed', { description: message });
      return false;
    } finally {
      setTesting(null);
    }
  };

  const sirenDevices = devices.filter((d) => d.device_type === 'siren');

  return {
    devices,
    sirenDevices,
    loading,
    saving,
    testing,
    addDevice,
    updateDevice,
    deleteDevice,
    toggleDevice,
    testDevice,
    refetch: fetchDevices,
  };
}
