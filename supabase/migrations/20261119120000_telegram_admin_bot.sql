-- Private admin Telegram bot: update dedupe + payment alert history + deposit triggers
CREATE TABLE IF NOT EXISTS public.telegram_bot_updates (
  update_id bigint PRIMARY KEY,
  chat_id bigint,
  received_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.telegram_bot_updates TO service_role;
ALTER TABLE public.telegram_bot_updates ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.telegram_payment_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source text NOT NULL,            -- deposits | zapupi | oxapay | test
  deposit_id text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('success','review','rejected')),
  method text NOT NULL,
  amount numeric,
  currency text,
  amount_inr numeric,
  user_id uuid,
  user_label text,
  reference text,
  wallet_inr numeric,
  send_status text NOT NULL DEFAULT 'queued' CHECK (send_status IN ('queued','sent','failed')),
  error text,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source, deposit_id, kind)
);
CREATE INDEX IF NOT EXISTS idx_tpa_created ON public.telegram_payment_alerts (created_at DESC);
GRANT SELECT ON public.telegram_payment_alerts TO authenticated;
GRANT ALL ON public.telegram_payment_alerts TO service_role;
ALTER TABLE public.telegram_payment_alerts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins read telegram alerts" ON public.telegram_payment_alerts;
CREATE POLICY "Admins read telegram alerts" ON public.telegram_payment_alerts
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE OR REPLACE FUNCTION public.tg_queue_payment_alert(
  p_source text, p_deposit_id text, p_kind text, p_method text, p_amount numeric,
  p_currency text, p_amount_inr numeric, p_user_id uuid, p_reference text, p_label text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE v_id uuid; v_secret text;
BEGIN
  BEGIN
    INSERT INTO public.telegram_payment_alerts(source, deposit_id, kind, method, amount, currency, amount_inr, user_id, reference, user_label)
    VALUES (p_source, p_deposit_id, p_kind, p_method, p_amount, p_currency, p_amount_inr, p_user_id, p_reference, p_label)
    ON CONFLICT (source, deposit_id, kind) DO NOTHING
    RETURNING id INTO v_id;
    IF v_id IS NULL THEN RETURN; END IF;
    SELECT decrypted_secret INTO v_secret FROM vault.decrypted_secrets WHERE name = 'telegram_admin_webhook_secret' LIMIT 1;
    IF v_secret IS NULL THEN RETURN; END IF;
    PERFORM net.http_post(
      url := 'http://kong:8000/functions/v1/telegram-admin-bot',
      headers := jsonb_build_object('Content-Type','application/json','x-internal-secret', v_secret),
      body := jsonb_build_object('action','send_payment_alert','alert_id', v_id));
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'telegram alert queue failed: %', SQLERRM;  -- never block the payment
  END;
END $$;
REVOKE ALL ON FUNCTION public.tg_queue_payment_alert(text,text,text,text,numeric,text,numeric,uuid,text,text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.tg_deposits_alert_trg() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_kind text; v_method text;
BEGIN
  BEGIN
    v_kind := CASE NEW.status WHEN 'approved' THEN 'success' WHEN 'pending' THEN 'review' WHEN 'rejected' THEN 'rejected' END;
    IF v_kind IS NULL OR (TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status) THEN RETURN NEW; END IF;
    v_method := CASE WHEN NEW.payment_method ILIKE '%binance%' THEN 'Binance'
                     WHEN NEW.payment_method ILIKE '%upi%' THEN 'UPI'
                     WHEN NEW.payment_method ILIKE ANY (ARRAY['%usdt%','%crypto%','%btc%','%trc%']) THEN 'Crypto'
                     ELSE 'Manual (' || coalesce(NEW.payment_method,'?') || ')' END;
    PERFORM public.tg_queue_payment_alert('deposits', NEW.id::text, v_kind, v_method, NEW.amount, NEW.currency,
      CASE WHEN upper(coalesce(NEW.currency,'')) = 'INR' THEN NEW.amount END, NEW.user_id, NEW.id::text);
  EXCEPTION WHEN OTHERS THEN RAISE WARNING 'tg deposits trigger: %', SQLERRM; END;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.tg_zapupi_alert_trg() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  BEGIN
    IF NEW.status = 'success' AND NEW.credited AND (TG_OP = 'INSERT' OR NOT (OLD.status = 'success' AND OLD.credited)) THEN
      PERFORM public.tg_queue_payment_alert('zapupi', NEW.id::text, 'success', 'UPI', NEW.amount_inr, 'INR', NEW.amount_inr,
        NEW.user_id, coalesce(NEW.utr, NEW.txn_id, NEW.order_id));
    END IF;
  EXCEPTION WHEN OTHERS THEN RAISE WARNING 'tg zapupi trigger: %', SQLERRM; END;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.tg_oxapay_alert_trg() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  BEGIN
    IF NEW.credited AND (TG_OP = 'INSERT' OR NOT OLD.credited) THEN
      PERFORM public.tg_queue_payment_alert('oxapay', NEW.id::text, 'success',
        CASE WHEN NEW.purpose = 'subscription' THEN 'Crypto (subscription)' ELSE 'Crypto' END,
        NEW.amount_usd, 'USD', NEW.amount_inr, NEW.user_id, coalesce(NEW.track_id, NEW.order_id), NEW.email);
    END IF;
  EXCEPTION WHEN OTHERS THEN RAISE WARNING 'tg oxapay trigger: %', SQLERRM; END;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS tg_payment_alert ON public.deposits;
CREATE TRIGGER tg_payment_alert AFTER INSERT OR UPDATE OF status ON public.deposits FOR EACH ROW EXECUTE FUNCTION public.tg_deposits_alert_trg();
DROP TRIGGER IF EXISTS tg_payment_alert ON public.zapupi_deposits;
CREATE TRIGGER tg_payment_alert AFTER INSERT OR UPDATE OF status, credited ON public.zapupi_deposits FOR EACH ROW EXECUTE FUNCTION public.tg_zapupi_alert_trg();
DROP TRIGGER IF EXISTS tg_payment_alert ON public.oxapay_deposits;
CREATE TRIGGER tg_payment_alert AFTER INSERT OR UPDATE OF status, credited ON public.oxapay_deposits FOR EACH ROW EXECUTE FUNCTION public.tg_oxapay_alert_trg();
