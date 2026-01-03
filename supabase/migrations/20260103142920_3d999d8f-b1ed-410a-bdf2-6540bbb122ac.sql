-- Create emergency contacts table for SOS alerts
CREATE TABLE public.emergency_contacts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID NOT NULL,
  contact_name TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  priority INTEGER NOT NULL CHECK (priority >= 1 AND priority <= 3),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(client_id, priority)
);

-- Enable RLS
ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;

-- Clients can manage their own emergency contacts
CREATE POLICY "Clients can view their own emergency contacts"
ON public.emergency_contacts
FOR SELECT
USING (auth.uid() = client_id);

CREATE POLICY "Clients can insert their own emergency contacts"
ON public.emergency_contacts
FOR INSERT
WITH CHECK (auth.uid() = client_id);

CREATE POLICY "Clients can update their own emergency contacts"
ON public.emergency_contacts
FOR UPDATE
USING (auth.uid() = client_id);

CREATE POLICY "Clients can delete their own emergency contacts"
ON public.emergency_contacts
FOR DELETE
USING (auth.uid() = client_id);

-- Add updated_at trigger
CREATE TRIGGER update_emergency_contacts_updated_at
BEFORE UPDATE ON public.emergency_contacts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();