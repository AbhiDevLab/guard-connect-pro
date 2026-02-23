
-- Drop the overly permissive SELECT policy
DROP POLICY IF EXISTS "Authenticated users can view guard profiles" ON public.guards;

-- Guards can view their own profile
CREATE POLICY "Guards can view their own profile"
ON public.guards FOR SELECT
USING (auth.uid() = user_id);

-- Clients can view guards assigned to their bookings
CREATE POLICY "Clients can view assigned guards"
ON public.guards FOR SELECT
USING (
  id IN (
    SELECT guard_id FROM bookings
    WHERE client_id = auth.uid()
    AND guard_id IS NOT NULL
  )
);

-- Clients can view guards they favorited
CREATE POLICY "Clients can view favorite guards"
ON public.guards FOR SELECT
USING (
  id IN (
    SELECT guard_id FROM favorite_guards
    WHERE client_id = auth.uid()
  )
);

-- Clients can browse available guards for booking (limited visibility)
CREATE POLICY "Clients can view available guards"
ON public.guards FOR SELECT
USING (
  is_available = true
  AND has_role(auth.uid(), 'client'::app_role)
);

-- Admins can view all guards
CREATE POLICY "Admins can view all guards"
ON public.guards FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));
