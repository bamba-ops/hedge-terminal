-- Add 10 additional funded day phases (Funded J6 to Funded J15) before payout
ALTER TABLE public.challenges
    ADD COLUMN IF NOT EXISTS funded_day6 NUMERIC,
    ADD COLUMN IF NOT EXISTS funded_day7 NUMERIC,
    ADD COLUMN IF NOT EXISTS funded_day8 NUMERIC,
    ADD COLUMN IF NOT EXISTS funded_day9 NUMERIC,
    ADD COLUMN IF NOT EXISTS funded_day10 NUMERIC,
    ADD COLUMN IF NOT EXISTS funded_day11 NUMERIC,
    ADD COLUMN IF NOT EXISTS funded_day12 NUMERIC,
    ADD COLUMN IF NOT EXISTS funded_day13 NUMERIC,
    ADD COLUMN IF NOT EXISTS funded_day14 NUMERIC,
    ADD COLUMN IF NOT EXISTS funded_day15 NUMERIC;

