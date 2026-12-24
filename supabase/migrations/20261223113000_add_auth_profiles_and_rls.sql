-- 1. Create profiles table for private username + role + trader_id auth
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
    trader_id UUID REFERENCES public.traders(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_profiles_trader_id ON public.profiles(trader_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 2. Private schema helpers (non-exposed schema, avoids RLS recursion on public.profiles)
CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.get_my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT role FROM public.profiles WHERE id = (SELECT auth.uid());
$$;

CREATE OR REPLACE FUNCTION private.get_my_trader_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT trader_id FROM public.profiles WHERE id = (SELECT auth.uid());
$$;

REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;
REVOKE ALL ON FUNCTION private.get_my_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.get_my_role() TO authenticated;
REVOKE ALL ON FUNCTION private.get_my_trader_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.get_my_trader_id() TO authenticated;

-- 3. RLS Policies on public.profiles
DROP POLICY IF EXISTS "Users can view own profile or admin all" ON public.profiles;
CREATE POLICY "Users can view own profile or admin all" ON public.profiles
    FOR SELECT TO authenticated
    USING (id = (SELECT auth.uid()) OR private.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Admins can insert profiles" ON public.profiles;
CREATE POLICY "Admins can insert profiles" ON public.profiles
    FOR INSERT TO authenticated
    WITH CHECK (private.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Admins can update profiles" ON public.profiles;
CREATE POLICY "Admins can update profiles" ON public.profiles
    FOR UPDATE TO authenticated
    USING (private.get_my_role() = 'admin')
    WITH CHECK (private.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Admins can delete profiles" ON public.profiles;
CREATE POLICY "Admins can delete profiles" ON public.profiles
    FOR DELETE TO authenticated
    USING (private.get_my_role() = 'admin');

-- 4. Tighten RLS on traders, challenges, payouts (admin full CRUD, user SELECT-only on own trader_id)
DROP POLICY IF EXISTS "Allow public read-write for traders" ON public.traders;
DROP POLICY IF EXISTS "Traders select by role" ON public.traders;
CREATE POLICY "Traders select by role" ON public.traders
    FOR SELECT TO authenticated
    USING (private.get_my_role() = 'admin' OR id = private.get_my_trader_id());

DROP POLICY IF EXISTS "Traders admin insert" ON public.traders;
CREATE POLICY "Traders admin insert" ON public.traders
    FOR INSERT TO authenticated
    WITH CHECK (private.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Traders admin update" ON public.traders;
CREATE POLICY "Traders admin update" ON public.traders
    FOR UPDATE TO authenticated
    USING (private.get_my_role() = 'admin')
    WITH CHECK (private.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Traders admin delete" ON public.traders;
CREATE POLICY "Traders admin delete" ON public.traders
    FOR DELETE TO authenticated
    USING (private.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Allow public read-write for challenges" ON public.challenges;
DROP POLICY IF EXISTS "Challenges select by role" ON public.challenges;
CREATE POLICY "Challenges select by role" ON public.challenges
    FOR SELECT TO authenticated
    USING (private.get_my_role() = 'admin' OR trader_id = private.get_my_trader_id());

DROP POLICY IF EXISTS "Challenges admin insert" ON public.challenges;
CREATE POLICY "Challenges admin insert" ON public.challenges
    FOR INSERT TO authenticated
    WITH CHECK (private.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Challenges admin update" ON public.challenges;
CREATE POLICY "Challenges admin update" ON public.challenges
    FOR UPDATE TO authenticated
    USING (private.get_my_role() = 'admin')
    WITH CHECK (private.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Challenges admin delete" ON public.challenges;
CREATE POLICY "Challenges admin delete" ON public.challenges
    FOR DELETE TO authenticated
    USING (private.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Allow public read-write for payouts" ON public.payouts;
DROP POLICY IF EXISTS "Payouts select by role" ON public.payouts;
CREATE POLICY "Payouts select by role" ON public.payouts
    FOR SELECT TO authenticated
    USING (private.get_my_role() = 'admin' OR trader_id = private.get_my_trader_id());

DROP POLICY IF EXISTS "Payouts admin insert" ON public.payouts;
CREATE POLICY "Payouts admin insert" ON public.payouts
    FOR INSERT TO authenticated
    WITH CHECK (private.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Payouts admin update" ON public.payouts;
CREATE POLICY "Payouts admin update" ON public.payouts
    FOR UPDATE TO authenticated
    USING (private.get_my_role() = 'admin')
    WITH CHECK (private.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Payouts admin delete" ON public.payouts;
CREATE POLICY "Payouts admin delete" ON public.payouts
    FOR DELETE TO authenticated
    USING (private.get_my_role() = 'admin');
