import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface BookingMessage {
  id: string;
  booking_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface BookingConversation {
  booking_id: string;
  guard_name: string;
  guard_id: string;
  service_type: string;
  scheduled_date: string;
  status: string;
  last_message?: string;
  last_message_at?: string;
  unread_count: number;
}

export function useBookingMessages(bookingId?: string) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [messages, setMessages] = useState<BookingMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const fetchMessages = async () => {
    if (!user || !bookingId) return;
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('booking_messages')
        .select('*')
        .eq('booking_id', bookingId)
        .order('created_at', { ascending: true });
      if (error) throw error;
      setMessages(data || []);
    } catch (err) {
      console.error('Error fetching booking messages:', err);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async (content: string) => {
    if (!user || !bookingId || !content.trim()) return;
    try {
      setSending(true);
      const { error } = await supabase
        .from('booking_messages')
        .insert({
          booking_id: bookingId,
          sender_id: user.id,
          content: content.trim(),
        });
      if (error) throw error;
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  const markAsRead = async () => {
    if (!user || !bookingId) return;
    await supabase
      .from('booking_messages')
      .update({ is_read: true })
      .eq('booking_id', bookingId)
      .neq('sender_id', user.id)
      .eq('is_read', false);
  };

  useEffect(() => {
    fetchMessages();
  }, [user, bookingId]);

  // Real-time subscription
  useEffect(() => {
    if (!user || !bookingId) return;
    const channel = supabase
      .channel(`booking-messages-${bookingId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'booking_messages',
          filter: `booking_id=eq.${bookingId}`,
        },
        (payload) => {
          const newMsg = payload.new as BookingMessage;
          setMessages((prev) => [...prev, newMsg]);
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, bookingId]);

  return { messages, loading, sending, sendMessage, markAsRead, refetch: fetchMessages };
}

export function useBookingConversations(role: 'client' | 'guard') {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<BookingConversation[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchConversations = async () => {
    if (!user) return;
    try {
      setLoading(true);

      if (role === 'client') {
        // Get bookings with assigned guards
        const { data: bookings, error } = await supabase
          .from('bookings')
          .select('id, service_type, scheduled_date, status, guard_id, guards(id, full_name)')
          .eq('client_id', user.id)
          .not('guard_id', 'is', null)
          .in('status', ['confirmed', 'in_progress', 'completed', 'awaiting_payment'])
          .order('scheduled_date', { ascending: false });

        if (error) throw error;

        const convos: BookingConversation[] = [];
        for (const b of bookings || []) {
          const guard = b.guards as any;
          // Get last message & unread count
          const { data: lastMsg } = await supabase
            .from('booking_messages')
            .select('content, created_at')
            .eq('booking_id', b.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

          const { count } = await supabase
            .from('booking_messages')
            .select('*', { count: 'exact', head: true })
            .eq('booking_id', b.id)
            .neq('sender_id', user.id)
            .eq('is_read', false);

          convos.push({
            booking_id: b.id,
            guard_name: guard?.full_name || 'Unknown Guard',
            guard_id: guard?.id || '',
            service_type: b.service_type,
            scheduled_date: b.scheduled_date,
            status: b.status || 'pending',
            last_message: lastMsg?.content,
            last_message_at: lastMsg?.created_at,
            unread_count: count || 0,
          });
        }
        setConversations(convos);
      } else {
        // Guard: get guard record first
        const { data: guardData } = await supabase
          .from('guards')
          .select('id')
          .eq('user_id', user.id)
          .single();

        if (!guardData) { setLoading(false); return; }

        const { data: bookings, error } = await supabase
          .from('bookings')
          .select('id, service_type, scheduled_date, status, client_id')
          .eq('guard_id', guardData.id)
          .in('status', ['confirmed', 'in_progress', 'completed', 'awaiting_payment'])
          .order('scheduled_date', { ascending: false });

        if (error) throw error;

        // Get client names from profiles
        const clientIds = [...new Set((bookings || []).map(b => b.client_id))];
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, full_name')
          .in('user_id', clientIds);

        const profileMap = new Map((profiles || []).map(p => [p.user_id, p.full_name]));

        const convos: BookingConversation[] = [];
        for (const b of bookings || []) {
          const { data: lastMsg } = await supabase
            .from('booking_messages')
            .select('content, created_at')
            .eq('booking_id', b.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

          const { count } = await supabase
            .from('booking_messages')
            .select('*', { count: 'exact', head: true })
            .eq('booking_id', b.id)
            .neq('sender_id', user.id)
            .eq('is_read', false);

          convos.push({
            booking_id: b.id,
            guard_name: profileMap.get(b.client_id) || 'Unknown Client',
            guard_id: b.client_id,
            service_type: b.service_type,
            scheduled_date: b.scheduled_date,
            status: b.status || 'pending',
            last_message: lastMsg?.content,
            last_message_at: lastMsg?.created_at,
            unread_count: count || 0,
          });
        }
        setConversations(convos);
      }
    } catch (err) {
      console.error('Error fetching conversations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, [user]);

  return { conversations, loading, refetch: fetchConversations };
}
