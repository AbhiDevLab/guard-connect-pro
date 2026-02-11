
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS name_changed boolean NOT NULL DEFAULT false;
