-- Read-only regression: both tables must deny direct mutations and anonymous reads.
SELECT bool_and(c.relrowsecurity
  AND has_table_privilege('authenticated',c.oid,'SELECT')
  AND NOT has_table_privilege('authenticated',c.oid,'INSERT')
  AND NOT has_table_privilege('authenticated',c.oid,'UPDATE')
  AND NOT has_table_privilege('authenticated',c.oid,'DELETE')
  AND NOT has_table_privilege('authenticated',c.oid,'TRUNCATE')
  AND NOT has_table_privilege('anon',c.oid,'SELECT')) AND count(*)=2 AS passed
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relname IN ('usdc_wallets','usdc_receipts');
