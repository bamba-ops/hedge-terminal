-- Add prop_firm association to challenges
ALTER TABLE public.challenges
    ADD COLUMN IF NOT EXISTS prop_firm TEXT;

ALTER TABLE public.challenges
    DROP CONSTRAINT IF EXISTS challenges_prop_firm_check;

ALTER TABLE public.challenges
    ADD CONSTRAINT challenges_prop_firm_check
    CHECK (
        prop_firm IS NULL
        OR prop_firm IN (
            'Lucid',
            'Tradeify',
            'MyFundedFuture',
            'Alpha Future',
            'Funded Future Family'
        )
    );

CREATE INDEX IF NOT EXISTS idx_challenges_prop_firm ON public.challenges(prop_firm);
