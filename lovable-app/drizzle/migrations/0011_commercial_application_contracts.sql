CREATE OR REPLACE FUNCTION public.commercial_save_record(p_org uuid, p_kind text, p_data jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
DECLARE r uuid; person uuid; price_table uuid; product uuid; opportunity public.opportunities; price public.price_items; terms public.price_tables; allowed text[];
BEGIN
 PERFORM public.require_operator();
 allowed:=CASE WHEN p_kind IN ('product','workflow') THEN ARRAY['owner','admin'] ELSE ARRAY['owner','admin','manager','seller'] END;
 PERFORM public.commercial_require_write(p_org,allowed);
 IF octet_length(p_data::text)>20000 THEN RAISE EXCEPTION 'record_too_large'; END IF;
 CASE p_kind
 WHEN 'person' THEN
  INSERT INTO public.people(organization_id,display_name) VALUES(p_org,p_data->>'name') RETURNING id INTO r;
  IF nullif(p_data->>'email','') IS NOT NULL THEN INSERT INTO public.contacts(organization_id,person_id,kind,value) VALUES(p_org,r,'email',p_data->>'email'); END IF;
 WHEN 'company' THEN
  INSERT INTO public.companies(organization_id,name,segment,website) VALUES(p_org,p_data->>'name',nullif(p_data->>'segment',''),nullif(p_data->>'website','')) RETURNING id INTO r;
 WHEN 'opportunity' THEN
  INSERT INTO public.opportunities(organization_id,title,person_id,stage_id,amount_cents,probability,expected_close_date)
  VALUES(p_org,p_data->>'title',(p_data->>'person_id')::uuid,(p_data->>'stage_id')::uuid,(p_data->>'amount_cents')::bigint,coalesce((p_data->>'probability')::numeric,0),nullif(p_data->>'expected_close_date','')::date) RETURNING id INTO r;
 WHEN 'move' THEN
  UPDATE public.opportunities SET stage_id=(p_data->>'stage_id')::uuid,loss_reason=nullif(p_data->>'loss_reason','') WHERE organization_id=p_org AND id=(p_data->>'id')::uuid RETURNING id INTO r;
  IF r IS NULL THEN RAISE EXCEPTION 'record_not_found'; END IF;
 WHEN 'product' THEN
  INSERT INTO public.products(organization_id,sku,name,description,category) VALUES(p_org,p_data->>'sku',p_data->>'name',coalesce(p_data->>'description',''),nullif(p_data->>'category','')) RETURNING id INTO product;
  INSERT INTO public.price_tables(organization_id,name,payment_terms) VALUES(p_org,'Preço de '||(p_data->>'name'),coalesce(p_data->>'payment_terms','')) RETURNING id INTO price_table;
  INSERT INTO public.price_items(organization_id,price_table_id,product_id,amount_cents,max_discount_pct,tax_pct)
  VALUES(p_org,price_table,product,(p_data->>'amount_cents')::bigint,coalesce((p_data->>'max_discount_pct')::numeric,0),coalesce((p_data->>'tax_pct')::numeric,0)); r:=product;
 WHEN 'proposal' THEN
  SELECT * INTO opportunity FROM public.opportunities WHERE organization_id=p_org AND id=(p_data->>'opportunity_id')::uuid;
  IF opportunity.person_id IS NULL THEN RAISE EXCEPTION 'proposal_person_required'; END IF;
  SELECT * INTO price FROM public.price_items WHERE organization_id=p_org AND id=(p_data->>'price_item_id')::uuid;
  IF price.id IS NULL THEN RAISE EXCEPTION 'catalog_price_required'; END IF;
  SELECT * INTO terms FROM public.price_tables WHERE organization_id=p_org AND id=price.price_table_id;
  INSERT INTO public.proposals(organization_id,opportunity_id,customer_id,customer_kind,payment_terms,currency)
  VALUES(p_org,opportunity.id,opportunity.person_id,'person',terms.payment_terms,terms.currency) RETURNING id INTO r;
  INSERT INTO public.proposal_items(organization_id,proposal_id,product_id,price_item_id,qty,unit_price_cents,discount_pct,tax_pct)
  VALUES(p_org,r,price.product_id,price.id,(p_data->>'qty')::numeric,price.amount_cents,coalesce((p_data->>'discount_pct')::numeric,0),price.tax_pct);
 WHEN 'note' THEN
  INSERT INTO public.notes(organization_id,entity_type,entity_id,body) VALUES(p_org,p_data->>'entity_type',(p_data->>'entity_id')::uuid,p_data->>'body') RETURNING id INTO r;
 WHEN 'conversation' THEN
  INSERT INTO public.conversations(organization_id,contact_id,channel,subject,priority) VALUES(p_org,(p_data->>'contact_id')::uuid,p_data->>'channel',p_data->>'subject',p_data->>'priority') RETURNING id INTO r;
 WHEN 'conversation_status' THEN
  UPDATE public.conversations SET status=p_data->>'status' WHERE organization_id=p_org AND id=(p_data->>'id')::uuid RETURNING id INTO r;
  IF r IS NULL THEN RAISE EXCEPTION 'record_not_found'; END IF;
 WHEN 'workflow' THEN
  INSERT INTO public.workflows(organization_id,key,trigger) VALUES(p_org,p_data->>'key',p_data->>'trigger') RETURNING id INTO r;
 ELSE RAISE EXCEPTION 'action_not_allowlisted';
 END CASE;
 RETURN r;
END $$;
REVOKE ALL ON FUNCTION public.commercial_save_record(uuid,text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.commercial_save_record(uuid,text,jsonb) TO authenticated,service_role;
CREATE TABLE public.commercial_documents (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES public.organizations(id),
 person_id uuid NOT NULL, token text NOT NULL CHECK(token~'^[a-f0-9]{64}$'), last4 text NOT NULL CHECK(last4~'^[0-9]{4}$'),
 kind text NOT NULL CHECK(kind IN ('cpf','cnpj')), created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(organization_id,person_id), FOREIGN KEY(organization_id,person_id) REFERENCES public.people(organization_id,id)
);
REVOKE ALL ON public.commercial_documents FROM PUBLIC,anon,authenticated;
GRANT SELECT(id,organization_id,person_id,last4,kind,created_at) ON public.commercial_documents TO authenticated;
GRANT ALL ON public.commercial_documents TO service_role;
ALTER TABLE public.commercial_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY documents_member_read ON public.commercial_documents FOR SELECT TO authenticated USING(public.commercial_has_role(organization_id,ARRAY['owner','admin','manager']) OR (public.commercial_role(organization_id)='seller' AND EXISTS(SELECT 1 FROM public.people p WHERE p.organization_id=commercial_documents.organization_id AND p.id=commercial_documents.person_id AND p.owner_user_id=auth.uid())));
CREATE OR REPLACE FUNCTION public.commercial_store_document(p_org uuid,p_actor uuid,p_person uuid,p_token text,p_last4 text,p_kind text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r uuid;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=p_actor AND role='admin') THEN RAISE EXCEPTION 'operator_required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.memberships m JOIN public.organizations o ON o.id=m.organization_id WHERE m.organization_id=p_org AND m.user_id=p_actor AND m.active AND o.active AND m.role IN ('owner','admin','manager','seller')) THEN RAISE EXCEPTION 'membership_required'; END IF;
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',p_actor,'role','authenticated')::text,true);
 PERFORM set_config('request.jwt.claim.sub',p_actor::text,true);
 PERFORM public.commercial_require_write(p_org,ARRAY['owner','admin','manager','seller']);
 IF NOT EXISTS(SELECT 1 FROM public.people WHERE organization_id=p_org AND id=p_person AND (public.commercial_role(p_org)<>'seller' OR owner_user_id=p_actor)) THEN RAISE EXCEPTION 'person_not_owned'; END IF;
 INSERT INTO public.commercial_documents(organization_id,person_id,token,last4,kind) VALUES(p_org,p_person,p_token,p_last4,p_kind)
 ON CONFLICT(organization_id,person_id) DO UPDATE SET token=EXCLUDED.token,last4=EXCLUDED.last4,kind=EXCLUDED.kind RETURNING id INTO r;
 PERFORM public.commercial_event(p_org,'document.protected','people',p_person);
 RETURN r;
END $$;
REVOKE ALL ON FUNCTION public.commercial_store_document(uuid,uuid,uuid,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.commercial_store_document(uuid,uuid,uuid,text,text,text) TO service_role;