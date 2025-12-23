-- Add indexes for faster lookups (realtime is already enabled)
CREATE INDEX IF NOT EXISTS idx_guard_locations_guard_id ON public.guard_locations(guard_id);
CREATE INDEX IF NOT EXISTS idx_guard_locations_booking_id ON public.guard_locations(booking_id);
CREATE INDEX IF NOT EXISTS idx_guard_locations_recorded_at ON public.guard_locations(recorded_at DESC);