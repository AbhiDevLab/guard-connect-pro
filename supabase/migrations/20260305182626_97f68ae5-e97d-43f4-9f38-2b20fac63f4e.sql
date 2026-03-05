
-- Table to store phone OTP codes for authentication
CREATE TABLE public.phone_otp_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  otp_code text NOT NULL,
  expires_at timestamp with time zone NOT NULL,
  used boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.phone_otp_codes ENABLE ROW LEVEL SECURITY;

-- No direct client access — only edge functions (service role) manage this table
-- Cleanup: auto-delete expired codes after 10 minutes via a function
CREATE OR REPLACE FUNCTION public.cleanup_expired_otp_codes()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = 'public'
AS $$
  DELETE FROM public.phone_otp_codes
  WHERE expires_at < now() - interval '10 minutes';
$$;
