
-- Create guard_bank_details table for salary payment info
CREATE TABLE public.guard_bank_details (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  guard_id uuid NOT NULL REFERENCES public.guards(id) ON DELETE CASCADE,
  institution_name text NOT NULL DEFAULT '',
  institution_number text NOT NULL DEFAULT '',
  transit_number text NOT NULL DEFAULT '',
  account_number text NOT NULL DEFAULT '',
  account_holder_name text NOT NULL DEFAULT '',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(guard_id)
);

-- Enable RLS
ALTER TABLE public.guard_bank_details ENABLE ROW LEVEL SECURITY;

-- Guards can insert their own bank details
CREATE POLICY "Guards can insert their own bank details"
ON public.guard_bank_details FOR INSERT
WITH CHECK (guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid()));

-- Guards can update their own bank details
CREATE POLICY "Guards can update their own bank details"
ON public.guard_bank_details FOR UPDATE
USING (guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid()));

-- Guards can view their own bank details
CREATE POLICY "Guards can view their own bank details"
ON public.guard_bank_details FOR SELECT
USING (guard_id IN (SELECT id FROM public.guards WHERE user_id = auth.uid()));

-- Admins can view all bank details
CREATE POLICY "Admins can view all bank details"
ON public.guard_bank_details FOR SELECT
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Updated at trigger
CREATE TRIGGER update_guard_bank_details_updated_at
BEFORE UPDATE ON public.guard_bank_details
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
