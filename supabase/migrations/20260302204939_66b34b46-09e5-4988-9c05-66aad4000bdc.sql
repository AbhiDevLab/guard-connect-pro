
DROP POLICY IF EXISTS "System can create alerts for users" ON public.alerts;

CREATE POLICY "Service role can create alerts"
ON public.alerts FOR INSERT
TO service_role
WITH CHECK (true);
