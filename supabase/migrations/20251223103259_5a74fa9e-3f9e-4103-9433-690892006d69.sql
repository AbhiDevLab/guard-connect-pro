-- Guard verification status enum
CREATE TYPE public.verification_status AS ENUM ('pending', 'in_review', 'approved', 'rejected');

-- Guard verification/onboarding table
CREATE TABLE public.guard_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guard_id UUID NOT NULL REFERENCES public.guards(id) ON DELETE CASCADE,
  status verification_status NOT NULL DEFAULT 'pending',
  background_check_status TEXT DEFAULT 'not_started',
  background_check_completed_at TIMESTAMPTZ,
  identity_verified BOOLEAN DEFAULT false,
  identity_document_url TEXT,
  address_verified BOOLEAN DEFAULT false,
  address_document_url TEXT,
  rejection_reason TEXT,
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(guard_id)
);

-- Guard certifications/training table
CREATE TABLE public.guard_certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guard_id UUID NOT NULL REFERENCES public.guards(id) ON DELETE CASCADE,
  certification_name TEXT NOT NULL,
  certification_type TEXT NOT NULL,
  issuing_authority TEXT,
  certificate_number TEXT,
  issued_date DATE,
  expiry_date DATE,
  document_url TEXT,
  is_verified BOOLEAN DEFAULT false,
  verified_by UUID,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Guard availability calendar
CREATE TABLE public.guard_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guard_id UUID NOT NULL REFERENCES public.guards(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(guard_id, day_of_week)
);

-- Guard reviews from clients
CREATE TABLE public.guard_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  guard_id UUID NOT NULL REFERENCES public.guards(id) ON DELETE CASCADE,
  client_id UUID NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_text TEXT,
  professionalism_rating INTEGER CHECK (professionalism_rating >= 1 AND professionalism_rating <= 5),
  punctuality_rating INTEGER CHECK (punctuality_rating >= 1 AND punctuality_rating <= 5),
  communication_rating INTEGER CHECK (communication_rating >= 1 AND communication_rating <= 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(booking_id)
);

-- Favorite guards for clients
CREATE TABLE public.favorite_guards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL,
  guard_id UUID NOT NULL REFERENCES public.guards(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(client_id, guard_id)
);

-- Recurring booking frequency enum
CREATE TYPE public.recurrence_frequency AS ENUM ('daily', 'weekly', 'biweekly', 'monthly');

-- Recurring bookings configuration
CREATE TABLE public.recurring_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL,
  service_type public.service_type NOT NULL,
  location_address TEXT NOT NULL,
  location_lat NUMERIC,
  location_lng NUMERIC,
  preferred_guard_id UUID REFERENCES public.guards(id),
  start_time TIME NOT NULL,
  duration_hours INTEGER NOT NULL,
  num_guards INTEGER DEFAULT 1,
  frequency recurrence_frequency NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  next_booking_date DATE,
  is_active BOOLEAN DEFAULT true,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.guard_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guard_certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guard_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guard_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorite_guards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_bookings ENABLE ROW LEVEL SECURITY;

-- Guard verifications policies
CREATE POLICY "Guards can view their own verification" ON public.guard_verifications
  FOR SELECT USING (guard_id IN (SELECT id FROM guards WHERE user_id = auth.uid()));

CREATE POLICY "Guards can update their own verification docs" ON public.guard_verifications
  FOR UPDATE USING (guard_id IN (SELECT id FROM guards WHERE user_id = auth.uid()));

CREATE POLICY "Guards can insert their verification" ON public.guard_verifications
  FOR INSERT WITH CHECK (guard_id IN (SELECT id FROM guards WHERE user_id = auth.uid()));

CREATE POLICY "Admins can view all verifications" ON public.guard_verifications
  FOR SELECT USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update all verifications" ON public.guard_verifications
  FOR UPDATE USING (has_role(auth.uid(), 'admin'));

-- Guard certifications policies
CREATE POLICY "Guards can view their own certifications" ON public.guard_certifications
  FOR SELECT USING (guard_id IN (SELECT id FROM guards WHERE user_id = auth.uid()));

CREATE POLICY "Guards can manage their own certifications" ON public.guard_certifications
  FOR ALL USING (guard_id IN (SELECT id FROM guards WHERE user_id = auth.uid()));

CREATE POLICY "Admins can view all certifications" ON public.guard_certifications
  FOR SELECT USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update certifications" ON public.guard_certifications
  FOR UPDATE USING (has_role(auth.uid(), 'admin'));

-- Guard availability policies
CREATE POLICY "Guards can manage their own availability" ON public.guard_availability
  FOR ALL USING (guard_id IN (SELECT id FROM guards WHERE user_id = auth.uid()));

CREATE POLICY "Anyone can view guard availability" ON public.guard_availability
  FOR SELECT USING (true);

-- Guard reviews policies
CREATE POLICY "Clients can create reviews for their bookings" ON public.guard_reviews
  FOR INSERT WITH CHECK (
    auth.uid() = client_id AND
    booking_id IN (SELECT id FROM bookings WHERE client_id = auth.uid() AND status = 'completed')
  );

CREATE POLICY "Reviews are publicly viewable" ON public.guard_reviews
  FOR SELECT USING (true);

CREATE POLICY "Clients can update their own reviews" ON public.guard_reviews
  FOR UPDATE USING (auth.uid() = client_id);

-- Favorite guards policies
CREATE POLICY "Clients can manage their favorites" ON public.favorite_guards
  FOR ALL USING (auth.uid() = client_id);

-- Recurring bookings policies
CREATE POLICY "Clients can manage their recurring bookings" ON public.recurring_bookings
  FOR ALL USING (auth.uid() = client_id);

CREATE POLICY "Admins can view all recurring bookings" ON public.recurring_bookings
  FOR SELECT USING (has_role(auth.uid(), 'admin'));

-- Update triggers for updated_at
CREATE TRIGGER update_guard_verifications_updated_at
  BEFORE UPDATE ON public.guard_verifications
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_guard_certifications_updated_at
  BEFORE UPDATE ON public.guard_certifications
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_guard_availability_updated_at
  BEFORE UPDATE ON public.guard_availability
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_guard_reviews_updated_at
  BEFORE UPDATE ON public.guard_reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_recurring_bookings_updated_at
  BEFORE UPDATE ON public.recurring_bookings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Function to update guard average rating when review is added
CREATE OR REPLACE FUNCTION public.update_guard_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE guards
  SET rating = (
    SELECT COALESCE(AVG(rating), 5.0)
    FROM guard_reviews
    WHERE guard_id = NEW.guard_id
  )
  WHERE id = NEW.guard_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_guard_rating_on_review
  AFTER INSERT OR UPDATE ON public.guard_reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_guard_rating();

-- Create storage bucket for certification documents
INSERT INTO storage.buckets (id, name, public) VALUES ('certifications', 'certifications', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for certifications
CREATE POLICY "Guards can upload their certifications"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'certifications' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Guards can view their certifications"
ON storage.objects FOR SELECT
USING (bucket_id = 'certifications' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Guards can delete their certifications"
ON storage.objects FOR DELETE
USING (bucket_id = 'certifications' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Admins can view all certifications"
ON storage.objects FOR SELECT
USING (bucket_id = 'certifications' AND has_role(auth.uid(), 'admin'));