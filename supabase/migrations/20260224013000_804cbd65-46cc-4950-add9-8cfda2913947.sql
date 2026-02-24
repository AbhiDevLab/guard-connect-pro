
-- 1. Make guard_id nullable so clients can create SOS without a guard
ALTER TABLE public.sos_alerts ALTER COLUMN guard_id DROP NOT NULL;

-- 2. Drop all existing INSERT/UPDATE policies
DROP POLICY IF EXISTS "Guards can create SOS alerts" ON public.sos_alerts;
DROP POLICY IF EXISTS "Clients can create SOS alerts" ON public.sos_alerts;
DROP POLICY IF EXISTS "Guards can update their own SOS alerts" ON public.sos_alerts;
DROP POLICY IF EXISTS "Clients can update their own SOS alerts" ON public.sos_alerts;

-- 3. Create strict INSERT policies that enforce ownership model
CREATE POLICY "Guards can create guard SOS alerts"
ON public.sos_alerts FOR INSERT
WITH CHECK (
  triggered_by = 'guard'
  AND guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid())
  AND client_id IS NULL
);

CREATE POLICY "Clients can create client SOS alerts"
ON public.sos_alerts FOR INSERT
WITH CHECK (
  triggered_by = 'client'
  AND client_id = auth.uid()
  AND (
    guard_id IS NULL
    OR guard_id IN (
      SELECT guard_id FROM public.bookings
      WHERE client_id = auth.uid()
        AND status IN ('confirmed', 'in_progress')
        AND guard_id IS NOT NULL
    )
  )
);

-- 4. Create strict UPDATE policies - users can only update their own alerts
CREATE POLICY "Guards can update their own SOS alerts"
ON public.sos_alerts FOR UPDATE
USING (
  triggered_by = 'guard'
  AND guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid())
);

CREATE POLICY "Clients can update their own SOS alerts"
ON public.sos_alerts FOR UPDATE
USING (
  triggered_by = 'client'
  AND client_id = auth.uid()
);
