export const PROP_FIRMS = [
  'Lucid',
  'Tradeify',
  'MyFundedFuture',
  'Alpha Future',
  'Funded Future Family',
] as const;

export type PropFirm = (typeof PROP_FIRMS)[number];
