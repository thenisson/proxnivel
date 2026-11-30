CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile select" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.bank_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  initial_bank numeric(14,2) NOT NULL,
  bank_since timestamptz NOT NULL DEFAULT now(),
  daily_goal_pct numeric(6,2) NOT NULL DEFAULT 5,
  stop_loss_pct numeric(6,2) NOT NULL DEFAULT 3,
  risk_pct numeric(6,2) NOT NULL DEFAULT 2,
  payout_pct numeric(6,2) NOT NULL DEFAULT 87,
  currency text NOT NULL DEFAULT 'BRL',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX bank_settings_user_created_idx ON public.bank_settings (user_id, created_at DESC);
GRANT SELECT, INSERT ON public.bank_settings TO authenticated;
GRANT ALL ON public.bank_settings TO service_role;
ALTER TABLE public.bank_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own settings select" ON public.bank_settings FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "own settings insert" ON public.bank_settings FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));

CREATE TABLE public.operations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  op_at timestamptz NOT NULL DEFAULT now(),
  amount numeric(14,2) NOT NULL CHECK (amount > 0),
  result text NOT NULL CHECK (result IN ('win','loss','draw')),
  payout_pct numeric(6,2) NOT NULL CHECK (payout_pct >= 0),
  profit numeric(14,2) NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX operations_user_op_at_idx ON public.operations (user_id, op_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.operations TO authenticated;
GRANT ALL ON public.operations TO service_role;
ALTER TABLE public.operations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own ops select" ON public.operations FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "own ops insert" ON public.operations FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "own ops update" ON public.operations FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "own ops delete" ON public.operations FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.compute_operation_profit()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.profit := CASE NEW.result
    WHEN 'win' THEN round(NEW.amount * NEW.payout_pct / 100, 2)
    WHEN 'loss' THEN -NEW.amount
    ELSE 0 END;
  RETURN NEW;
END $$;
CREATE TRIGGER operations_profit BEFORE INSERT OR UPDATE ON public.operations FOR EACH ROW EXECUTE FUNCTION public.compute_operation_profit();