-- Run as the schema owner in a rolled-back transaction; no user data changed.
BEGIN;
DO $$ DECLARE a public.services; b public.services; restored public.services; BEGIN
 INSERT INTO public.services(name,category,provider_id,provider_service_id,price,min_quantity,max_quantity,is_active) VALUES('Number regression A','Other',NULL,'number-regression-a',10,1,1000,false) RETURNING * INTO a;
 INSERT INTO public.services(name,category,provider_id,provider_service_id,price,min_quantity,max_quantity,is_active) VALUES('Number regression B','Other',NULL,'number-regression-b',10,1,1000,false) RETURNING * INTO b;
 IF a.api_service_id<1001 OR b.api_service_id<>a.api_service_id+1 THEN RAISE EXCEPTION 'New numbers must start at 1001+ and be consecutive'; END IF;
 DELETE FROM public.services WHERE id=a.id;
 INSERT INTO public.services(name,category,provider_id,provider_service_id,price,min_quantity,max_quantity,is_active) VALUES('Number regression A reimport','Other',NULL,'number-regression-a',10,1,1000,false) RETURNING * INTO restored;
 IF restored.api_service_id<>a.api_service_id THEN RAISE EXCEPTION 'Reimport number changed'; END IF;
 BEGIN
  UPDATE public.services SET api_service_id=999999 WHERE id=restored.id;
  RAISE EXCEPTION 'Immutable service number accepted change';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM<>'Website service number is permanent' THEN RAISE; END IF;
 END;
END $$;
ROLLBACK;
