-- Make the incidents bucket private and update storage policies

-- Update the bucket to be private
UPDATE storage.buckets SET public = false WHERE id = 'incidents';

-- Drop the overly permissive view policy
DROP POLICY IF EXISTS "Anyone can view incident photos" ON storage.objects;

-- Create restricted view policies
-- Guards can view photos from their own incidents
CREATE POLICY "Guards can view their incident photos"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'incidents' 
  AND auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM guards g
    WHERE g.user_id = auth.uid()
    AND (storage.foldername(name))[1] = g.id::text
  )
);

-- Clients can view photos from incidents related to their bookings
CREATE POLICY "Clients can view incident photos from their bookings"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'incidents'
  AND auth.uid() IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM incidents i
    JOIN bookings b ON b.id = i.booking_id
    WHERE b.client_id = auth.uid()
    AND (storage.foldername(name))[1] = i.guard_id::text
  )
);

-- Admins can view all incident photos
CREATE POLICY "Admins can view all incident photos"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'incidents'
  AND has_role(auth.uid(), 'admin'::app_role)
);