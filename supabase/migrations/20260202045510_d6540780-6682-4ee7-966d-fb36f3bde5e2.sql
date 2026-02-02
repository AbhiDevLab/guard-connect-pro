
-- Create enum for government ID types
CREATE TYPE public.gov_id_type AS ENUM ('pr', 'work_permit', 'study_permit', 'citizen');

-- Create enum for gender
CREATE TYPE public.gender_type AS ENUM ('male', 'female', 'other');

-- Create enum for shift preference
CREATE TYPE public.shift_preference AS ENUM ('day', 'night', 'both');

-- Create enum for availability days
CREATE TYPE public.availability_days AS ENUM ('weekdays', 'weekends', 'all');

-- Create guard registration details table
CREATE TABLE public.guard_registration_details (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  guard_id UUID REFERENCES public.guards(id) ON DELETE CASCADE NOT NULL UNIQUE,
  
  -- Personal Information
  fathers_spouse_name TEXT,
  date_of_birth DATE,
  gender gender_type,
  current_address TEXT,
  city TEXT,
  province TEXT,
  postal_code TEXT,
  
  -- Identification Details
  gov_id_type gov_id_type,
  gov_id_number TEXT,
  gov_id_expiry DATE,
  
  -- Security License Details
  security_license_number TEXT,
  security_license_expiry DATE,
  has_first_aid_cpr BOOLEAN DEFAULT false,
  first_aid_cpr_expiry DATE,
  
  -- Additional Certifications
  has_smart_serve BOOLEAN DEFAULT false,
  has_whmis BOOLEAN DEFAULT false,
  has_use_of_force BOOLEAN DEFAULT false,
  has_fire_watch BOOLEAN DEFAULT false,
  other_certifications TEXT,
  
  -- Work Eligibility
  sin_last_three TEXT,
  legally_allowed_to_work BOOLEAN DEFAULT true,
  
  -- Availability
  preferred_shift shift_preference,
  available_days availability_days,
  can_do_mobile_patrol BOOLEAN DEFAULT false,
  
  -- Experience
  previous_company_name TEXT,
  total_experience_months INTEGER DEFAULT 0,
  sites_worked TEXT[], -- Array of site types
  
  -- Emergency Contact
  emergency_contact_name TEXT,
  emergency_contact_relationship TEXT,
  emergency_contact_phone TEXT,
  
  -- Registration Status
  registration_completed BOOLEAN DEFAULT false,
  declaration_signed BOOLEAN DEFAULT false,
  declaration_signed_at TIMESTAMP WITH TIME ZONE,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.guard_registration_details ENABLE ROW LEVEL SECURITY;

-- Guards can view their own registration details
CREATE POLICY "Guards can view their own registration"
ON public.guard_registration_details
FOR SELECT
USING (guard_id IN (
  SELECT id FROM guards WHERE user_id = auth.uid()
));

-- Guards can insert their own registration details
CREATE POLICY "Guards can insert their own registration"
ON public.guard_registration_details
FOR INSERT
WITH CHECK (guard_id IN (
  SELECT id FROM guards WHERE user_id = auth.uid()
));

-- Guards can update their own registration details
CREATE POLICY "Guards can update their own registration"
ON public.guard_registration_details
FOR UPDATE
USING (guard_id IN (
  SELECT id FROM guards WHERE user_id = auth.uid()
));

-- Admins can view all registrations
CREATE POLICY "Admins can view all registrations"
ON public.guard_registration_details
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Admins can update all registrations
CREATE POLICY "Admins can update all registrations"
ON public.guard_registration_details
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Add trigger for updated_at
CREATE TRIGGER update_guard_registration_details_updated_at
BEFORE UPDATE ON public.guard_registration_details
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
