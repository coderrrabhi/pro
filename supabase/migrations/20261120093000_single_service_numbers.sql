BEGIN;
CREATE SEQUENCE public.website_service_number_seq START 1001;
CREATE TABLE public.website_service_numbers (
  service_no bigint PRIMARY KEY DEFAULT nextval('public.website_service_number_seq'),
  service_id uuid NOT NULL UNIQUE,
  provider_id text,
  provider_service_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.website_service_numbers TO service_role;
ALTER TABLE public.website_service_numbers ENABLE ROW LEVEL SECURITY;
GRANT USAGE, SELECT ON SEQUENCE public.website_service_number_seq TO service_role;
ALTER TABLE public.services ALTER COLUMN api_service_id DROP IDENTITY;
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS platform text;
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS service_type text NOT NULL DEFAULT 'default';
ALTER TABLE public.single_order_services ADD COLUMN service_no bigint;
ALTER TABLE public.single_order_services ADD COLUMN service_type text NOT NULL DEFAULT 'default';
ALTER TABLE public.single_order_services ADD COLUMN average_time text;
ALTER TABLE public.orders ADD COLUMN custom_comments text;
CREATE FUNCTION public.detect_service_platform(value text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
 SELECT CASE WHEN value ~* 'instagram|\mig\M' THEN 'Instagram' WHEN value ~* 'youtube' THEN 'YouTube' WHEN value ~* 'tiktok' THEN 'TikTok' WHEN value ~* 'facebook' THEN 'Facebook' WHEN value ~* 'telegram' THEN 'Telegram' WHEN value ~* 'twitter|\mx\M' THEN 'Twitter/X' WHEN value ~* 'spotify' THEN 'Spotify' ELSE 'Other' END
$$;
DO $$ DECLARE r record; n bigint; BEGIN
 FOR r IN SELECT s.* FROM public.services s LEFT JOIN public.single_order_services c ON c.service_id=s.id ORDER BY (c.id IS NULL),c.created_at,s.created_at,s.id LOOP
  INSERT INTO public.website_service_numbers(service_id,provider_id,provider_service_id) VALUES(r.id,r.provider_id,r.provider_service_id) RETURNING service_no INTO n;
  UPDATE public.services SET api_service_id=n,platform=public.detect_service_platform(name || ' ' || category) WHERE id=r.id;
 END LOOP;
END $$;
UPDATE public.single_order_services c SET service_no=s.api_service_id, average_time=s.start_time FROM public.services s WHERE s.id=c.service_id;
ALTER TABLE public.single_order_services ALTER COLUMN service_no SET NOT NULL;
CREATE FUNCTION public.assign_website_service_number() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n bigint; BEGIN
 IF TG_OP='UPDATE' THEN
  IF NEW.api_service_id IS DISTINCT FROM OLD.api_service_id THEN RAISE EXCEPTION 'Website service number is permanent'; END IF;
  RETURN NEW;
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('service-number:'||coalesce(NEW.provider_id,'')||':'||coalesce(NEW.provider_service_id,''),0));
 SELECT service_no INTO n FROM public.website_service_numbers WHERE service_id=NEW.id;
 IF n IS NULL THEN
  SELECT r.service_no INTO n FROM public.website_service_numbers r WHERE r.provider_id IS NOT DISTINCT FROM NEW.provider_id AND r.provider_service_id IS NOT DISTINCT FROM NEW.provider_service_id AND NOT EXISTS(SELECT 1 FROM public.services s WHERE s.api_service_id=r.service_no) ORDER BY r.service_no LIMIT 1 FOR UPDATE;
  IF n IS NOT NULL THEN UPDATE public.website_service_numbers SET service_id=NEW.id WHERE service_no=n;
  ELSE INSERT INTO public.website_service_numbers(service_id,provider_id,provider_service_id) VALUES(NEW.id,NEW.provider_id,NEW.provider_service_id) RETURNING service_no INTO n; END IF;
 END IF;
 NEW.api_service_id=n;
 NEW.platform=coalesce(nullif(NEW.platform,''),public.detect_service_platform(NEW.name || ' ' || NEW.category));
 RETURN NEW;
END $$;
CREATE TRIGGER website_service_number BEFORE INSERT OR UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION public.assign_website_service_number();
CREATE FUNCTION public.assign_catalogue_service_number() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 SELECT api_service_id INTO NEW.service_no FROM public.services WHERE id=NEW.service_id;
 IF NEW.service_no IS NULL THEN RAISE EXCEPTION 'Website service mapping missing'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER catalogue_service_number BEFORE INSERT OR UPDATE ON public.single_order_services FOR EACH ROW EXECUTE FUNCTION public.assign_catalogue_service_number();
-- Catalogue provider IDs and costs are available only through the authenticated admin handler.
DROP POLICY "Read available single order services" ON public.single_order_services;
CREATE POLICY "Admin catalogue access" ON public.single_order_services FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'));
CREATE VIEW public.user_services WITH (security_barrier=true) AS
SELECT id,api_service_id,name,category,description,price,min_quantity,max_quantity,speed,quality,drip_feed_enabled,is_active,start_time,refill,cancel_allowed,drop_type,created_at,updated_at,platform,service_type FROM public.services WHERE is_active;
GRANT SELECT ON public.user_services TO anon, authenticated, service_role;
DROP POLICY "Anyone can view active services" ON public.services;
CREATE FUNCTION public.sync_catalogue_metadata() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 UPDATE public.single_order_services SET platform=NEW.platform,category=NEW.category,name=NEW.name,description=NEW.description,min_quantity=NEW.min_quantity,max_quantity=NEW.max_quantity,is_active=NEW.is_active WHERE service_id=NEW.id;
 RETURN NEW;
END $$;
CREATE TRIGGER sync_catalogue_metadata AFTER UPDATE OF platform,category,name,description,min_quantity,max_quantity,is_active ON public.services FOR EACH ROW EXECUTE FUNCTION public.sync_catalogue_metadata();
-- Client references to this view preserve order-service joins without exposing provider metadata.

NOTIFY pgrst, 'reload schema';
COMMIT;
