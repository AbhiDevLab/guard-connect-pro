-- Create shifts table for guard shift management
CREATE TABLE public.shifts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  guard_id UUID NOT NULL REFERENCES public.guards(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  check_in_time TIMESTAMP WITH TIME ZONE,
  check_out_time TIMESTAMP WITH TIME ZONE,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'active', 'completed', 'cancelled')),
  total_hours NUMERIC,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create patrol_checkpoints table
CREATE TABLE public.patrol_checkpoints (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  shift_id UUID NOT NULL REFERENCES public.shifts(id) ON DELETE CASCADE,
  guard_id UUID NOT NULL REFERENCES public.guards(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  completed_at TIMESTAMP WITH TIME ZONE,
  lat NUMERIC,
  lng NUMERIC,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create incidents table
CREATE TABLE public.incidents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  guard_id UUID NOT NULL REFERENCES public.guards(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  shift_id UUID REFERENCES public.shifts(id) ON DELETE SET NULL,
  incident_type TEXT NOT NULL CHECK (incident_type IN ('suspicious_activity', 'trespassing', 'theft', 'vandalism', 'medical', 'fire', 'other')),
  severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  location_description TEXT,
  lat NUMERIC,
  lng NUMERIC,
  photo_urls TEXT[],
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved', 'closed')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create sos_alerts table
CREATE TABLE public.sos_alerts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  guard_id UUID NOT NULL REFERENCES public.guards(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  lat NUMERIC,
  lng NUMERIC,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'responding', 'resolved')),
  resolved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patrol_checkpoints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sos_alerts ENABLE ROW LEVEL SECURITY;

-- Shifts RLS policies
CREATE POLICY "Guards can view their own shifts"
ON public.shifts FOR SELECT
USING (guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid()));

CREATE POLICY "Guards can create their own shifts"
ON public.shifts FOR INSERT
WITH CHECK (guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid()));

CREATE POLICY "Guards can update their own shifts"
ON public.shifts FOR UPDATE
USING (guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid()));

-- Clients can view shifts for their bookings
CREATE POLICY "Clients can view shifts for their bookings"
ON public.shifts FOR SELECT
USING (booking_id IN (SELECT id FROM public.bookings WHERE client_id = auth.uid()));

-- Patrol checkpoints RLS policies
CREATE POLICY "Guards can view their own checkpoints"
ON public.patrol_checkpoints FOR SELECT
USING (guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid()));

CREATE POLICY "Guards can create their own checkpoints"
ON public.patrol_checkpoints FOR INSERT
WITH CHECK (guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid()));

CREATE POLICY "Guards can update their own checkpoints"
ON public.patrol_checkpoints FOR UPDATE
USING (guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid()));

-- Incidents RLS policies
CREATE POLICY "Guards can view their own incidents"
ON public.incidents FOR SELECT
USING (guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid()));

CREATE POLICY "Guards can create incidents"
ON public.incidents FOR INSERT
WITH CHECK (guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid()));

CREATE POLICY "Guards can update their own incidents"
ON public.incidents FOR UPDATE
USING (guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid()));

-- Clients can view incidents for their bookings
CREATE POLICY "Clients can view incidents for their bookings"
ON public.incidents FOR SELECT
USING (booking_id IN (SELECT id FROM public.bookings WHERE client_id = auth.uid()));

-- SOS alerts RLS policies
CREATE POLICY "Guards can view their own SOS alerts"
ON public.sos_alerts FOR SELECT
USING (guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid()));

CREATE POLICY "Guards can create SOS alerts"
ON public.sos_alerts FOR INSERT
WITH CHECK (guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid()));

CREATE POLICY "Guards can update their own SOS alerts"
ON public.sos_alerts FOR UPDATE
USING (guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid()));

-- Clients can view SOS alerts for their bookings
CREATE POLICY "Clients can view SOS alerts for their bookings"
ON public.sos_alerts FOR SELECT
USING (booking_id IN (SELECT id FROM public.bookings WHERE client_id = auth.uid()));

-- Create storage bucket for incident photos
INSERT INTO storage.buckets (id, name, public) VALUES ('incidents', 'incidents', true);

-- Storage policies for incident photos
CREATE POLICY "Guards can upload incident photos"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'incidents' AND auth.uid() IS NOT NULL);

CREATE POLICY "Anyone can view incident photos"
ON storage.objects FOR SELECT
USING (bucket_id = 'incidents');

CREATE POLICY "Guards can delete their own incident photos"
ON storage.objects FOR DELETE
USING (bucket_id = 'incidents' AND auth.uid() IS NOT NULL);

-- Enable realtime for relevant tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.incidents;
ALTER PUBLICATION supabase_realtime ADD TABLE public.sos_alerts;

-- Create indexes
CREATE INDEX idx_shifts_guard_id ON public.shifts(guard_id);
CREATE INDEX idx_shifts_booking_id ON public.shifts(booking_id);
CREATE INDEX idx_shifts_status ON public.shifts(status);
CREATE INDEX idx_checkpoints_shift_id ON public.patrol_checkpoints(shift_id);
CREATE INDEX idx_incidents_guard_id ON public.incidents(guard_id);
CREATE INDEX idx_incidents_booking_id ON public.incidents(booking_id);
CREATE INDEX idx_sos_alerts_guard_id ON public.sos_alerts(guard_id);
CREATE INDEX idx_sos_alerts_status ON public.sos_alerts(status);

-- Trigger for updated_at
CREATE TRIGGER update_shifts_updated_at
BEFORE UPDATE ON public.shifts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_incidents_updated_at
BEFORE UPDATE ON public.incidents
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();