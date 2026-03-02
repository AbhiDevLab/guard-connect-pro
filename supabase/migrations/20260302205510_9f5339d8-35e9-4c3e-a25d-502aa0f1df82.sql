
-- Create a SECURITY DEFINER function to check if a guard is assigned to a client's booking
-- This bypasses RLS and breaks the infinite recursion cycle
CREATE OR REPLACE FUNCTION public.is_guard_assigned_to_client(_guard_id uuid, _client_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.bookings
    WHERE guard_id = _guard_id
      AND client_id = _client_id
      AND guard_id IS NOT NULL
  )
$$;

-- Drop the problematic policy that causes recursion
DROP POLICY IF EXISTS "Clients can view assigned guards" ON public.guards;

-- Recreate it using the SECURITY DEFINER function (no recursion)
CREATE POLICY "Clients can view assigned guards"
ON public.guards FOR SELECT
USING (public.is_guard_assigned_to_client(id, auth.uid()));
