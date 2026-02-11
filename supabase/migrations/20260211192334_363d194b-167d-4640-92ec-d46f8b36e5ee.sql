-- Create trigger to sync profiles.full_name to guards.full_name
CREATE OR REPLACE FUNCTION public.sync_guard_name_from_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.full_name IS DISTINCT FROM OLD.full_name THEN
    UPDATE public.guards
    SET full_name = NEW.full_name
    WHERE user_id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER sync_guard_name_on_profile_update
AFTER UPDATE OF full_name ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.sync_guard_name_from_profile();