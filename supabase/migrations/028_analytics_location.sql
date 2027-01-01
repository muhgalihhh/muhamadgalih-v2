-- ============================================================
-- Where a visit comes from, as Vercel guesses it from the network.
-- Only country (ISO code) and city; the IP address is never stored.
-- ============================================================

ALTER TABLE analytics_pageviews ADD COLUMN IF NOT EXISTS country text, ADD COLUMN IF NOT EXISTS city text;
