CREATE TABLE public.privacy_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text NOT NULL,
  request_type text NOT NULL CHECK (request_type IN ('access', 'correction', 'erasure', 'withdraw_consent', 'nominate_representative', 'grievance')),
  details text NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'resolved')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT privacy_requests_name_length CHECK (char_length(btrim(full_name)) BETWEEN 1 AND 100),
  CONSTRAINT privacy_requests_email_length CHECK (char_length(btrim(email)) BETWEEN 3 AND 255),
  CONSTRAINT privacy_requests_details_length CHECK (char_length(btrim(details)) BETWEEN 1 AND 2000)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.privacy_requests TO authenticated;
GRANT ALL ON public.privacy_requests TO service_role;
ALTER TABLE public.privacy_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can view privacy requests" ON public.privacy_requests FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));
CREATE POLICY "Admins can update privacy requests" ON public.privacy_requests FOR UPDATE TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));
CREATE POLICY "Admins can delete privacy requests" ON public.privacy_requests FOR DELETE TO authenticated USING (public.is_admin(auth.uid()));

CREATE TABLE public.consent_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_hash text NOT NULL CHECK (subject_hash ~ '^[0-9a-f]{64}$'),
  purpose text NOT NULL CHECK (purpose IN ('analytics', 'contact_processing', 'privacy_rights_processing', 'admin_authentication')),
  action text NOT NULL CHECK (action IN ('granted', 'withdrawn')),
  source text NOT NULL CHECK (source IN ('cookie_preferences', 'contact_form', 'privacy_request', 'admin_sign_in')),
  consent_version text NOT NULL CHECK (char_length(consent_version) BETWEEN 1 AND 50),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.consent_logs TO authenticated;
GRANT ALL ON public.consent_logs TO service_role;
ALTER TABLE public.consent_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can view consent logs" ON public.consent_logs FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));

CREATE TABLE public.public_submission_rate_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier_hash text NOT NULL CHECK (identifier_hash ~ '^[0-9a-f]{64}$'),
  submitted_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.public_submission_rate_events TO service_role;
ALTER TABLE public.public_submission_rate_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can send contact messages" ON public.contact_messages;
REVOKE INSERT ON public.contact_messages FROM PUBLIC, anon, authenticated;
GRANT INSERT ON public.contact_messages TO service_role;

CREATE OR REPLACE FUNCTION public.validate_contact_message_submission()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF char_length(btrim(NEW.name)) NOT BETWEEN 1 AND 100 THEN
    RAISE EXCEPTION 'Name must contain 1 to 100 characters' USING ERRCODE = '22023';
  END IF;
  IF char_length(btrim(NEW.email)) NOT BETWEEN 3 AND 255 OR btrim(NEW.email) !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' THEN
    RAISE EXCEPTION 'Email address is invalid' USING ERRCODE = '22023';
  END IF;
  IF char_length(btrim(NEW.message)) NOT BETWEEN 1 AND 1000 THEN
    RAISE EXCEPTION 'Message must contain 1 to 1000 characters' USING ERRCODE = '22023';
  END IF;
  NEW.name := btrim(NEW.name);
  NEW.email := lower(btrim(NEW.email));
  NEW.message := btrim(NEW.message);
  RETURN NEW;
END;
$$;
CREATE TRIGGER validate_contact_message_submission
BEFORE INSERT ON public.contact_messages
FOR EACH ROW EXECUTE FUNCTION public.validate_contact_message_submission();

CREATE OR REPLACE FUNCTION public.validate_privacy_request_submission()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF char_length(btrim(NEW.full_name)) NOT BETWEEN 1 AND 100 THEN
    RAISE EXCEPTION 'Name must contain 1 to 100 characters' USING ERRCODE = '22023';
  END IF;
  IF char_length(btrim(NEW.email)) NOT BETWEEN 3 AND 255 OR btrim(NEW.email) !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' THEN
    RAISE EXCEPTION 'Email address is invalid' USING ERRCODE = '22023';
  END IF;
  IF char_length(btrim(NEW.details)) NOT BETWEEN 1 AND 2000 THEN
    RAISE EXCEPTION 'Request details must contain 1 to 2000 characters' USING ERRCODE = '22023';
  END IF;
  NEW.full_name := btrim(NEW.full_name);
  NEW.email := lower(btrim(NEW.email));
  NEW.details := btrim(NEW.details);
  RETURN NEW;
END;
$$;
CREATE TRIGGER validate_privacy_request_submission
BEFORE INSERT ON public.privacy_requests
FOR EACH ROW EXECUTE FUNCTION public.validate_privacy_request_submission();
CREATE TRIGGER update_privacy_requests_updated_at
BEFORE UPDATE ON public.privacy_requests
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.reject_consent_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  RAISE EXCEPTION 'Consent records are append-only' USING ERRCODE = '55000';
END;
$$;
CREATE TRIGGER consent_logs_append_only
BEFORE UPDATE OR DELETE ON public.consent_logs
FOR EACH ROW EXECUTE FUNCTION public.reject_consent_log_mutation();

CREATE OR REPLACE FUNCTION public.consume_public_submission_rate_limit(
  p_current_hash text,
  p_previous_hash text,
  p_lock_hash text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_recent_count integer;
  v_cutoff timestamptz := now() - interval '15 minutes';
BEGIN
  IF p_current_hash !~ '^[0-9a-f]{64}$' OR p_previous_hash !~ '^[0-9a-f]{64}$' OR p_lock_hash !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'Invalid rate-limit identifier' USING ERRCODE = '22023';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(p_lock_hash, 0));
  DELETE FROM public.public_submission_rate_events WHERE submitted_at < v_cutoff;
  SELECT count(*) INTO v_recent_count
  FROM public.public_submission_rate_events
  WHERE identifier_hash IN (p_current_hash, p_previous_hash) AND submitted_at >= v_cutoff;
  IF v_recent_count >= 5 THEN
    RETURN false;
  END IF;
  INSERT INTO public.public_submission_rate_events (identifier_hash) VALUES (p_current_hash);
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.consume_public_submission_rate_limit(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_public_submission_rate_limit(text, text, text) TO service_role;