-- Add 'requested' status to booking_status enum for request-based guard assignment
ALTER TYPE booking_status ADD VALUE IF NOT EXISTS 'requested' BEFORE 'pending';

-- Add policy for guards to update bookings assigned to them (to accept/decline)
CREATE POLICY "Guards can update bookings assigned to them"
ON public.bookings
FOR UPDATE
USING (guard_id IN (SELECT id FROM guards WHERE user_id = auth.uid()))
WITH CHECK (guard_id IN (SELECT id FROM guards WHERE user_id = auth.uid()));