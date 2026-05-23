
ALTER TABLE public.client_smart_devices
  ADD COLUMN IF NOT EXISTS phone_number TEXT;

ALTER TABLE public.client_smart_devices
  ALTER COLUMN webhook_url DROP NOT NULL;

ALTER TABLE public.client_smart_devices
  DROP CONSTRAINT IF EXISTS client_smart_devices_endpoint_check;

ALTER TABLE public.client_smart_devices
  ADD CONSTRAINT client_smart_devices_endpoint_check
  CHECK (
    (webhook_url IS NOT NULL AND length(trim(webhook_url)) > 0)
    OR (phone_number IS NOT NULL AND length(trim(phone_number)) > 0)
  );
