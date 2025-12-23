-- Fix PUBLIC_DATA_EXPOSURE: Guards table should require authentication
-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Guards are viewable by everyone" ON public.guards;

-- Add policy requiring authentication
CREATE POLICY "Authenticated users can view guard profiles"
ON public.guards FOR SELECT
USING (auth.role() = 'authenticated');