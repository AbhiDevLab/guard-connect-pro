-- Add policy for guards to view open booking requests (broadcast bookings)
CREATE POLICY "Guards can view open booking requests" 
ON public.bookings FOR SELECT 
USING (
  status = 'pending' 
  AND guard_id IS NULL 
  AND EXISTS (SELECT 1 FROM guards WHERE guards.user_id = auth.uid())
);

-- Add policy for guards to claim open bookings (first-come, first-served)
CREATE POLICY "Guards can claim open bookings" 
ON public.bookings FOR UPDATE 
USING (
  status = 'pending' 
  AND guard_id IS NULL 
  AND EXISTS (SELECT 1 FROM guards WHERE guards.user_id = auth.uid())
)
WITH CHECK (
  guard_id IN (SELECT id FROM guards WHERE user_id = auth.uid())
  AND status = 'awaiting_payment'
);