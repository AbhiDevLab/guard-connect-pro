import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export type DeviceType = 'siren' | 'camera' | 'light';
export type DeviceBrand = 'ifttt' | 'yolink' | 'home_assistant' | 'other';

export interface SmartDevice {
  id: string;
  client_id: string;
  device_type: DeviceType;
  device_brand: string;
  device_name: string;
  webhook_url: string;
  is_enabled: boolean;
  last_triggered_at: string | null;
  created_at: string;
  updated_at: string;
}

interface CreateDeviceInput {
  device_type: DeviceType;
  device_brand: DeviceBrand;
  device_name: string;
  webhook_url: string;
}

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

      // Type assertion since the enum type from DB needs to be cast
      setDevices((data || []) as SmartDevice[]);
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

    // Basic URL validation
    try {
      new URL(input.webhook_url);
    } catch {
      toast.error('Please enter a valid webhook URL');
      return null;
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
          webhook_url: input.webhook_url,
        })
        .select()
        .single();

      if (error) throw error;

      setDevices((prev) => [data as SmartDevice, ...prev]);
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
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      setDevices((prev) =>
        prev.map((d) => (d.id === id ? (data as SmartDevice) : d))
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
          action: 'start',
        },
      });

      if (error) throw error;

      if (data?.triggered > 0) {
        toast.success('Siren test triggered!', {
          description: 'Your siren should sound now. It will stop automatically.',
        });
      } else {
        toast.warning('No response from siren', {
          description: 'Check your webhook URL and IFTTT connection.',
        });
      }

      // Wait 3 seconds then send stop signal
      setTimeout(async () => {
        await supabase.functions.invoke('trigger-smart-siren', {
          body: {
            client_id: user.id,
            action: 'stop',
          },
        });
      }, 3000);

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
