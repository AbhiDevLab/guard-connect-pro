-- Allow clients to view ALL guard locations (any authenticated client)
DROP POLICY IF EXISTS "Clients can view guard locations for their bookings or favorites" ON public.guard_locations;

CREATE POLICY "Clients can view all guard locations" 
ON public.guard_locations 
FOR SELECT 
USING (
  auth.role() = 'authenticated'
);