CREATE TABLE public.usdc_wallets (
  organization_id uuid PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  network text NOT NULL CHECK (network IN ('base','polygon','arbitrum')),
  address text NOT NULL CHECK (address ~ '^0x[0-9a-fA-F]{40}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
REVOKE ALL ON TABLE public.usdc_wallets FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.usdc_wallets TO authenticated;
GRANT ALL ON TABLE public.usdc_wallets TO service_role;
ALTER TABLE public.usdc_wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_read ON public.usdc_wallets FOR SELECT TO authenticated USING (public.commercial_role(organization_id) IS NOT NULL);

CREATE TABLE public.usdc_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  proposal_id uuid,
  network text NOT NULL CHECK (network IN ('base','polygon','arbitrum')),
  wallet_address text NOT NULL CHECK (wallet_address ~ '^0x[0-9a-fA-F]{40}$'),
  amount_micros bigint NOT NULL CHECK (amount_micros > 0 AND amount_micros <= 10000000000000),
  transaction_hash text NOT NULL CHECK (transaction_hash ~ '^0x[0-9a-f]{64}$'),
  confirmed_by uuid,
  confirmed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT usdc_receipts_organization_id_id_key UNIQUE (organization_id,id),
  CONSTRAINT usdc_receipts_organization_id_proposal_id_fkey FOREIGN KEY (organization_id,proposal_id) REFERENCES public.proposals(organization_id,id),
  CONSTRAINT usdc_receipts_unique_transaction UNIQUE (organization_id,network,transaction_hash)
);
CREATE INDEX usdc_receipts_organization_created_idx ON public.usdc_receipts (organization_id,created_at DESC,id);
CREATE INDEX usdc_receipts_proposal_idx ON public.usdc_receipts (organization_id,proposal_id);
REVOKE ALL ON TABLE public.usdc_receipts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.usdc_receipts TO authenticated;
GRANT ALL ON TABLE public.usdc_receipts TO service_role;
ALTER TABLE public.usdc_receipts ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_read ON public.usdc_receipts FOR SELECT TO authenticated USING (public.commercial_role(organization_id) IS NOT NULL);

CREATE FUNCTION public.commercial_set_usdc_wallet(p_org uuid,p_network text,p_address text,p_confirm text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  PERFORM public.require_operator();
  PERFORM public.commercial_require_write(p_org,ARRAY['owner','admin']);
  IF p_confirm<>'SIM' THEN RAISE EXCEPTION 'confirmation_required'; END IF;
  IF p_network NOT IN ('base','polygon','arbitrum') THEN RAISE EXCEPTION 'usdc_network_invalid'; END IF;
  IF p_address IS NULL OR p_address !~ '^0x[0-9a-fA-F]{40}$' THEN RAISE EXCEPTION 'usdc_address_invalid'; END IF;
  INSERT INTO public.usdc_wallets(organization_id,network,address,updated_by)
  VALUES(p_org,p_network,p_address,auth.uid())
  ON CONFLICT(organization_id) DO UPDATE SET network=EXCLUDED.network,address=EXCLUDED.address,updated_by=auth.uid(),updated_at=clock_timestamp();
  PERFORM public.commercial_event(p_org,'usdc_wallet.updated','organizations',p_org);
  RETURN p_org;
END
$function$;
REVOKE ALL ON FUNCTION public.commercial_set_usdc_wallet(uuid,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.commercial_set_usdc_wallet(uuid,text,text,text) TO authenticated;

CREATE FUNCTION public.commercial_confirm_usdc_receipt(p_org uuid,p_proposal uuid,p_amount_micros bigint,p_transaction_hash text,p_confirm text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE wallet public.usdc_wallets;
DECLARE receipt uuid;
BEGIN
  PERFORM public.require_operator();
  PERFORM public.commercial_require_write(p_org,ARRAY['owner','admin','manager']);
  IF p_confirm<>'SIM' THEN RAISE EXCEPTION 'confirmation_required'; END IF;
  IF p_amount_micros IS NULL OR p_amount_micros<=0 OR p_amount_micros>10000000000000 THEN RAISE EXCEPTION 'usdc_amount_invalid'; END IF;
  IF p_transaction_hash IS NULL OR p_transaction_hash !~ '^0x[0-9a-fA-F]{64}$' THEN RAISE EXCEPTION 'usdc_transaction_invalid'; END IF;
  SELECT * INTO wallet FROM public.usdc_wallets WHERE organization_id=p_org;
  IF wallet.organization_id IS NULL THEN RAISE EXCEPTION 'usdc_wallet_required'; END IF;
  IF p_proposal IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.proposals WHERE organization_id=p_org AND id=p_proposal) THEN RAISE EXCEPTION 'proposal_not_in_organization'; END IF;
  INSERT INTO public.usdc_receipts(organization_id,proposal_id,network,wallet_address,amount_micros,transaction_hash,confirmed_by)
  VALUES(p_org,p_proposal,wallet.network,wallet.address,p_amount_micros,lower(p_transaction_hash),auth.uid()) RETURNING id INTO receipt;
  PERFORM public.commercial_event(p_org,'usdc_receipt.confirmed','usdc_receipts',receipt);
  RETURN receipt;
END
$function$;
REVOKE ALL ON FUNCTION public.commercial_confirm_usdc_receipt(uuid,uuid,bigint,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.commercial_confirm_usdc_receipt(uuid,uuid,bigint,text,text) TO authenticated;
