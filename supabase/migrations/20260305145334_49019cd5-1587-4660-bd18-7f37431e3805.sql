
-- Create booking_messages table for direct client-guard messaging
CREATE TABLE public.booking_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL,
  content TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.booking_messages ENABLE ROW LEVEL SECURITY;

-- Create a SECURITY DEFINER function to check if user is part of a booking
CREATE OR REPLACE FUNCTION public.is_booking_participant(_user_id uuid, _booking_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.bookings b
    LEFT JOIN public.guards g ON g.id = b.guard_id
    WHERE b.id = _booking_id
      AND (b.client_id = _user_id OR g.user_id = _user_id)
  )
$$;

-- Clients and guards can view messages for their bookings
CREATE POLICY "Participants can view booking messages"
ON public.booking_messages FOR SELECT
USING (public.is_booking_participant(auth.uid(), booking_id));

-- Participants can send messages
CREATE POLICY "Participants can send booking messages"
ON public.booking_messages FOR INSERT
WITH CHECK (
  auth.uid() = sender_id
  AND public.is_booking_participant(auth.uid(), booking_id)
);

-- Participants can mark messages as read
CREATE POLICY "Participants can update message read status"
ON public.booking_messages FOR UPDATE
USING (public.is_booking_participant(auth.uid(), booking_id));

-- Admins can view all
CREATE POLICY "Admins can view all booking messages"
ON public.booking_messages FOR SELECT
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.booking_messages;
