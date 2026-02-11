-- Update guard_locations RLS policy to allow clients to view locations for favorite guards
DROP POLICY IF EXISTS "Clients can view guard locations for their bookings" ON public.guard_locations;

CREATE POLICY "Clients can view guard locations for their bookings or favorites" 
ON public.guard_locations 
FOR SELECT 
USING (
  (booking_id IN ( 
    SELECT bookings.id
    FROM bookings
    WHERE (bookings.client_id = auth.uid())
  ))
  OR
  (guard_id IN (
    SELECT favorite_guards.guard_id
    FROM favorite_guards
    WHERE favorite_guards.client_id = auth.uid()
  ))
);