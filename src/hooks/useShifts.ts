import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface Shift {
  id: string;
  guard_id: string;
  booking_id: string | null;
  check_in_time: string | null;
  check_out_time: string | null;
  status: string;
  total_hours: number | null;
  notes: string | null;
  created_at: string;
  booking?: {
    location_address: string;
    service_type: string;
    client_id: string;
  };
}

interface Checkpoint {
  id: string;
  shift_id: string;
  guard_id: string;
  name: string;
  completed_at: string | null;
  lat: number | null;
  lng: number | null;
  notes: string | null;
}

export function useShifts() {
  const { user } = useAuth();
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [activeShift, setActiveShift] = useState<Shift | null>(null);
  const [checkpoints, setCheckpoints] = useState<Checkpoint[]>([]);
  const [guardId, setGuardId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Get guard ID
  useEffect(() => {
    async function fetchGuardId() {
      if (!user) return;
      const { data } = await supabase
        .from('guards')
        .select('id')
        .eq('user_id', user.id)
        .single();
      if (data) setGuardId(data.id);
    }
    fetchGuardId();
  }, [user]);

  // Fetch shifts
  const fetchShifts = useCallback(async () => {
    if (!guardId) return;
    setLoading(true);

    const { data, error } = await supabase
      .from('shifts')
      .select(`
        *,
        booking:bookings(location_address, service_type, client_id)
      `)
      .eq('guard_id', guardId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching shifts:', error);
    } else {
      setShifts(data || []);
      const active = data?.find(s => s.status === 'active');
      setActiveShift(active || null);
    }
    setLoading(false);
  }, [guardId]);

  // Fetch checkpoints for active shift
  const fetchCheckpoints = useCallback(async () => {
    if (!activeShift || !guardId) return;

    const { data, error } = await supabase
      .from('patrol_checkpoints')
      .select('*')
      .eq('shift_id', activeShift.id)
      .order('created_at', { ascending: true });

    if (!error) {
      setCheckpoints(data || []);
    }
  }, [activeShift, guardId]);

  useEffect(() => {
    fetchShifts();
  }, [fetchShifts]);

  useEffect(() => {
    fetchCheckpoints();
  }, [fetchCheckpoints]);

  // Check in to shift
  const checkIn = async (bookingId?: string) => {
    if (!guardId) {
      toast.error('Guard profile not found');
      return null;
    }

    const { data, error } = await supabase
      .from('shifts')
      .insert({
        guard_id: guardId,
        booking_id: bookingId || null,
        check_in_time: new Date().toISOString(),
        status: 'active',
      })
      .select()
      .single();

    if (error) {
      toast.error('Failed to check in');
      console.error(error);
      return null;
    }

    // Create default checkpoints
    const defaultCheckpoints = [
      'Main Entrance',
      'Parking Level 1',
      'Parking Level 2',
      'Rooftop Access',
    ];

    await supabase.from('patrol_checkpoints').insert(
      defaultCheckpoints.map(name => ({
        shift_id: data.id,
        guard_id: guardId,
        name,
      }))
    );

    toast.success('Checked in successfully');
    await fetchShifts();
    await fetchCheckpoints();
    return data;
  };

  // Check out from shift
  const checkOut = async () => {
    if (!activeShift) {
      toast.error('No active shift');
      return;
    }

    const checkInTime = new Date(activeShift.check_in_time!);
    const checkOutTime = new Date();
    const totalHours = (checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60 * 60);

    const { error } = await supabase
      .from('shifts')
      .update({
        check_out_time: checkOutTime.toISOString(),
        status: 'completed',
        total_hours: Math.round(totalHours * 100) / 100,
      })
      .eq('id', activeShift.id);

    if (error) {
      toast.error('Failed to check out');
      console.error(error);
      return;
    }

    toast.success(`Checked out. Total: ${totalHours.toFixed(1)} hours`);
    setActiveShift(null);
    await fetchShifts();
  };

  // Complete checkpoint
  const completeCheckpoint = async (checkpointId: string, notes?: string) => {
    const { error } = await supabase
      .from('patrol_checkpoints')
      .update({
        completed_at: new Date().toISOString(),
        notes,
      })
      .eq('id', checkpointId);

    if (error) {
      toast.error('Failed to complete checkpoint');
      return;
    }

    toast.success('Checkpoint completed');
    await fetchCheckpoints();
  };

  return {
    shifts,
    activeShift,
    checkpoints,
    loading,
    guardId,
    checkIn,
    checkOut,
    completeCheckpoint,
    refetch: fetchShifts,
  };
}
