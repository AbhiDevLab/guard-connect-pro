-- Create enum for device types
CREATE TYPE device_type AS ENUM ('siren', 'camera', 'light');

-- Create table for client smart devices
CREATE TABLE public.client_smart_devices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_type device_type NOT NULL DEFAULT 'siren',
  device_brand TEXT NOT NULL DEFAULT 'ifttt',
  device_name TEXT NOT NULL,
  webhook_url TEXT NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  last_triggered_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.client_smart_devices ENABLE ROW LEVEL SECURITY;

-- Clients can view their own devices
CREATE POLICY "Clients can view their own devices"
ON public.client_smart_devices FOR SELECT
USING (auth.uid() = client_id);

-- Clients can insert their own devices
CREATE POLICY "Clients can insert their own devices"
ON public.client_smart_devices FOR INSERT
WITH CHECK (auth.uid() = client_id);

-- Clients can update their own devices
CREATE POLICY "Clients can update their own devices"
ON public.client_smart_devices FOR UPDATE
USING (auth.uid() = client_id);

-- Clients can delete their own devices
CREATE POLICY "Clients can delete their own devices"
ON public.client_smart_devices FOR DELETE
USING (auth.uid() = client_id);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_client_smart_devices_updated_at
BEFORE UPDATE ON public.client_smart_devices
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add columns to sos_alerts for tracking siren triggers (if not exists)
ALTER TABLE public.sos_alerts 
ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS triggered_by TEXT DEFAULT 'guard',
ADD COLUMN IF NOT EXISTS emergency_called BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS webhook_sent BOOLEAN DEFAULT false;

-- Update RLS to allow clients to create SOS alerts
CREATE POLICY "Clients can create SOS alerts"
ON public.sos_alerts FOR INSERT
WITH CHECK (auth.uid() = client_id);

-- Allow clients to update their own SOS alerts
CREATE POLICY "Clients can update their own SOS alerts"
ON public.sos_alerts FOR UPDATE
USING (auth.uid() = client_id);

-- Allow clients to view their own SOS alerts
CREATE POLICY "Clients can view their own SOS alerts"
ON public.sos_alerts FOR SELECT
USING (auth.uid() = client_id);