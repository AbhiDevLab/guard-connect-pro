-- Create enum for booking status
CREATE TYPE public.booking_status AS ENUM ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled');

-- Create enum for service type
CREATE TYPE public.service_type AS ENUM ('event', 'residential', 'commercial', 'personal');

-- Create enum for alert type
CREATE TYPE public.alert_type AS ENUM ('info', 'warning', 'success', 'error');

-- Create guards table (guard profiles with availability and location)
CREATE TABLE public.guards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    phone TEXT,
    avatar_url TEXT,
    is_available BOOLEAN DEFAULT true,
    current_lat DECIMAL(10, 8),
    current_lng DECIMAL(11, 8),
    hourly_rate DECIMAL(10, 2) DEFAULT 25.00,
    rating DECIMAL(2, 1) DEFAULT 5.0,
    total_shifts INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create bookings table
CREATE TABLE public.bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    guard_id UUID REFERENCES public.guards(id) ON DELETE SET NULL,
    service_type service_type NOT NULL,
    status booking_status DEFAULT 'pending',
    location_address TEXT NOT NULL,
    location_lat DECIMAL(10, 8),
    location_lng DECIMAL(11, 8),
    scheduled_date DATE NOT NULL,
    start_time TIME NOT NULL,
    duration_hours INTEGER NOT NULL,
    num_guards INTEGER DEFAULT 1,
    total_amount DECIMAL(10, 2),
    notes TEXT,
    payment_status TEXT DEFAULT 'unpaid',
    payment_intent_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create alerts table for client notifications
CREATE TABLE public.alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE,
    type alert_type NOT NULL DEFAULT 'info',
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create chat messages table for support
CREATE TABLE public.chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    content TEXT NOT NULL,
    is_from_support BOOLEAN DEFAULT false,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create guard_locations table for tracking history
CREATE TABLE public.guard_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    guard_id UUID REFERENCES public.guards(id) ON DELETE CASCADE NOT NULL,
    booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE,
    lat DECIMAL(10, 8) NOT NULL,
    lng DECIMAL(11, 8) NOT NULL,
    recorded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.guards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guard_locations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for guards table
CREATE POLICY "Guards are viewable by everyone"
ON public.guards FOR SELECT
USING (true);

CREATE POLICY "Guards can update their own profile"
ON public.guards FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Guards can insert their own profile"
ON public.guards FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- RLS Policies for bookings table
CREATE POLICY "Clients can view their own bookings"
ON public.bookings FOR SELECT
USING (auth.uid() = client_id);

CREATE POLICY "Clients can create their own bookings"
ON public.bookings FOR INSERT
WITH CHECK (auth.uid() = client_id);

CREATE POLICY "Clients can update their own bookings"
ON public.bookings FOR UPDATE
USING (auth.uid() = client_id);

CREATE POLICY "Guards can view bookings assigned to them"
ON public.bookings FOR SELECT
USING (guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid()));

-- RLS Policies for alerts table
CREATE POLICY "Users can view their own alerts"
ON public.alerts FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own alerts"
ON public.alerts FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "System can create alerts for users"
ON public.alerts FOR INSERT
WITH CHECK (true);

-- RLS Policies for chat_messages table
CREATE POLICY "Users can view their own messages"
ON public.chat_messages FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own messages"
ON public.chat_messages FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own messages"
ON public.chat_messages FOR UPDATE
USING (auth.uid() = user_id);

-- RLS Policies for guard_locations table
CREATE POLICY "Clients can view guard locations for their bookings"
ON public.guard_locations FOR SELECT
USING (
    booking_id IN (SELECT id FROM public.bookings WHERE client_id = auth.uid())
);

CREATE POLICY "Guards can insert their own locations"
ON public.guard_locations FOR INSERT
WITH CHECK (
    guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid())
);

-- Enable realtime for relevant tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.alerts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.guard_locations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;

-- Create timestamp update triggers
CREATE TRIGGER update_guards_updated_at
    BEFORE UPDATE ON public.guards
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_bookings_updated_at
    BEFORE UPDATE ON public.bookings
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Function to auto-create guard profile when user signs up as guard
CREATE OR REPLACE FUNCTION public.handle_guard_signup()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM public.user_roles 
        WHERE user_id = NEW.user_id AND role = 'guard'
    ) THEN
        INSERT INTO public.guards (user_id, full_name)
        SELECT NEW.user_id, p.full_name
        FROM public.profiles p
        WHERE p.user_id = NEW.user_id
        ON CONFLICT (user_id) DO NOTHING;
    END IF;
    RETURN NEW;
END;
$$;

-- Trigger to create guard profile on role assignment
CREATE TRIGGER on_guard_role_created
    AFTER INSERT ON public.user_roles
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_guard_signup();