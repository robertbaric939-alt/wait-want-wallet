CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));
CREATE POLICY "Users delete own profile" ON public.profiles FOR DELETE TO authenticated USING (id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, left(coalesce(nullif(trim(NEW.raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(NEW.email, ''), '@', 1)), 60))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 120),
  price numeric(12,2) NOT NULL CHECK (price > 0),
  category text NOT NULL CHECK (category IN ('Clothes', 'Electronics', 'Food & drinks', 'Entertainment', 'Other')),
  link text CHECK (link IS NULL OR char_length(link) <= 2000),
  reason text CHECK (reason IS NULL OR char_length(reason) <= 1000),
  wait_period text NOT NULL CHECK (wait_period IN ('24h', '3d', '7d')),
  wait_until timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'bought', 'skipped')),
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX items_user_id_created_at_idx ON public.items (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.items TO authenticated;
GRANT ALL ON public.items TO service_role;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own items" ON public.items FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users insert own items" ON public.items FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users update own items" ON public.items FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete own items" ON public.items FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.items_before_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    NEW.created_at := now();
    NEW.status := 'waiting';
    NEW.decided_at := NULL;
    NEW.wait_until := NULL;
  END IF;
  IF NEW.wait_until IS NULL THEN
    NEW.wait_until := NEW.created_at + CASE NEW.wait_period
      WHEN '24h' THEN interval '24 hours'
      WHEN '3d' THEN interval '3 days'
      ELSE interval '7 days'
    END;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER items_before_insert
  BEFORE INSERT ON public.items
  FOR EACH ROW EXECUTE FUNCTION public.items_before_insert();

CREATE OR REPLACE FUNCTION public.items_before_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;
  NEW.user_id := OLD.user_id;
  NEW.created_at := OLD.created_at;
  NEW.wait_period := OLD.wait_period;
  NEW.wait_until := OLD.wait_until;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF OLD.status <> 'waiting' THEN
      RAISE EXCEPTION 'A decision has already been made for this item';
    END IF;
    IF OLD.wait_until > now() THEN
      RAISE EXCEPTION 'The waiting period has not ended yet';
    END IF;
    NEW.decided_at := now();
  ELSE
    NEW.decided_at := OLD.decided_at;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER items_before_update
  BEFORE UPDATE ON public.items
  FOR EACH ROW EXECUTE FUNCTION public.items_before_update();