-- Create invoices table
CREATE TABLE public.invoices (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
    client_id UUID NOT NULL,
    guard_id UUID REFERENCES public.guards(id) ON DELETE SET NULL,
    invoice_number TEXT NOT NULL UNIQUE,
    amount NUMERIC NOT NULL,
    tax_amount NUMERIC DEFAULT 0,
    total_amount NUMERIC NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    due_date DATE,
    paid_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view all invoices" ON public.invoices FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can create invoices" ON public.invoices FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update invoices" ON public.invoices FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Clients can view their own invoices" ON public.invoices FOR SELECT USING (auth.uid() = client_id);

CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create anomaly_alerts table
CREATE TABLE public.anomaly_alerts (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    guard_id UUID REFERENCES public.guards(id) ON DELETE CASCADE,
    booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
    alert_type TEXT NOT NULL,
    description TEXT NOT NULL,
    severity TEXT NOT NULL DEFAULT 'medium',
    ai_confidence NUMERIC,
    status TEXT NOT NULL DEFAULT 'new',
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by UUID,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.anomaly_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view all anomaly alerts" ON public.anomaly_alerts FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update anomaly alerts" ON public.anomaly_alerts FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "System can create anomaly alerts" ON public.anomaly_alerts FOR INSERT WITH CHECK (true);

-- Create patrol_routes table
CREATE TABLE public.patrol_routes (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE,
    guard_id UUID REFERENCES public.guards(id) ON DELETE SET NULL,
    waypoints JSONB NOT NULL DEFAULT '[]',
    estimated_duration_minutes INTEGER,
    status TEXT NOT NULL DEFAULT 'active',
    created_by UUID,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.patrol_routes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage patrol routes" ON public.patrol_routes FOR ALL USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Guards can view their assigned routes" ON public.patrol_routes FOR SELECT USING (guard_id IN (SELECT id FROM guards WHERE user_id = auth.uid()));

CREATE TRIGGER update_patrol_routes_updated_at BEFORE UPDATE ON public.patrol_routes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Add admin policies to existing tables
CREATE POLICY "Admins can view all bookings" ON public.bookings FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update all bookings" ON public.bookings FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can view all shifts" ON public.shifts FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can view all incidents" ON public.incidents FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can view all SOS alerts" ON public.sos_alerts FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can view all user roles" ON public.user_roles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage user roles" ON public.user_roles FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update user roles" ON public.user_roles FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update all guards" ON public.guards FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));