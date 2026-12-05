-- Currency rates are public reference data, but they must never be writable by
-- the anon/authenticated roles. The public publishable key ships to browsers,
-- so without RLS any visitor could poison every user's displayed balances.
ALTER TABLE public.currency_rates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Currency rates are publicly readable" ON public.currency_rates;
CREATE POLICY "Currency rates are publicly readable"
ON public.currency_rates
FOR SELECT
TO anon, authenticated
USING (true);

REVOKE INSERT, UPDATE, DELETE ON public.currency_rates FROM anon, authenticated;
GRANT SELECT ON public.currency_rates TO anon, authenticated;
