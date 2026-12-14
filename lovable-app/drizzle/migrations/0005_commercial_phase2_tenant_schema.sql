CREATE TABLE public.organizations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid GENERATED ALWAYS AS (id) STORED REFERENCES public.organizations(id), name text NOT NULL, slug text NOT NULL UNIQUE, timezone text NOT NULL DEFAULT 'America/Sao_Paulo', currency text NOT NULL DEFAULT 'BRL', active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), created_by uuid DEFAULT auth.uid(), UNIQUE(organization_id,id), CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$')
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organizations TO authenticated;
GRANT ALL ON public.organizations TO service_role;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.memberships (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES public.organizations(id), user_id uuid NOT NULL, role text NOT NULL CHECK(role IN ('owner','admin','manager','seller','viewer')), active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), created_by uuid DEFAULT auth.uid(), UNIQUE(organization_id,id), UNIQUE(organization_id,user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.memberships TO authenticated;
GRANT ALL ON public.memberships TO service_role;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;

DO $schema$
DECLARE t record; base text;
BEGIN
FOR t IN SELECT * FROM (VALUES
('agent_grants',false,'agent_id text NOT NULL, actions text[] NOT NULL DEFAULT ''{}'', autonomy text NOT NULL DEFAULT ''assistido'' CHECK(autonomy IN (''assistido'',''semiautonomo'',''autonomo_controlado'')), active boolean NOT NULL DEFAULT false, UNIQUE(organization_id,agent_id)'),
('integration_grants',false,'integration text NOT NULL, scopes text[] NOT NULL DEFAULT ''{}'', active boolean NOT NULL DEFAULT false, expires_at timestamptz, UNIQUE(organization_id,integration)'),
('people',false,'display_name text NOT NULL, document_token text, document_last4 text, document_kind text NOT NULL DEFAULT ''none'' CHECK(document_kind IN (''cpf'',''cnpj'',''none'')), consent_status text NOT NULL DEFAULT ''unknown'', owner_user_id uuid NOT NULL DEFAULT auth.uid(), CHECK(document_token IS NULL OR document_token ~ ''^[a-f0-9]{64}$''), CHECK(document_last4 IS NULL OR document_last4 ~ ''^[0-9]{4}$'')'),
('companies',false,'name text NOT NULL, document_token text, document_last4 text, segment text, size_band text, website text, owner_user_id uuid NOT NULL DEFAULT auth.uid(), CHECK(document_token IS NULL OR document_token ~ ''^[a-f0-9]{64}$''), CHECK(document_last4 IS NULL OR document_last4 ~ ''^[0-9]{4}$'')'),
('contacts',false,'person_id uuid, company_id uuid, kind text NOT NULL CHECK(kind IN (''email'',''phone'',''whatsapp'',''other'')), value text NOT NULL, verified_at timestamptz, preferred_channel boolean NOT NULL DEFAULT false, opted_out boolean NOT NULL DEFAULT false, locale text NOT NULL DEFAULT ''pt-BR'', owner_user_id uuid NOT NULL DEFAULT auth.uid(), CHECK(num_nonnulls(person_id,company_id)=1)'),
('addresses',false,'person_id uuid, company_id uuid, line1 text NOT NULL, line2 text, city text, state text, postal_code text, country text NOT NULL DEFAULT ''BR'', owner_user_id uuid NOT NULL DEFAULT auth.uid(), CHECK(num_nonnulls(person_id,company_id)=1)'),
('tags',false,'name text NOT NULL, UNIQUE(organization_id,name)'),
('entity_tags',false,'tag_id uuid NOT NULL, entity_type text NOT NULL, entity_id uuid NOT NULL, UNIQUE(organization_id,tag_id,entity_type,entity_id)'),
('notes',false,'entity_type text NOT NULL, entity_id uuid NOT NULL, author uuid NOT NULL DEFAULT auth.uid(), body text NOT NULL, visible_to_agent boolean NOT NULL DEFAULT false, owner_user_id uuid NOT NULL DEFAULT auth.uid()'),
('attachments',false,'entity_type text NOT NULL, entity_id uuid NOT NULL, storage_path text NOT NULL, mime text NOT NULL, size_bytes bigint NOT NULL CHECK(size_bytes BETWEEN 0 AND 10485760), uploaded_by uuid NOT NULL DEFAULT auth.uid(), owner_user_id uuid NOT NULL DEFAULT auth.uid(), UNIQUE(organization_id,storage_path)'),
('activities',false,'entity_type text NOT NULL, entity_id uuid NOT NULL, kind text NOT NULL, direction text, subject text, body text, due_at timestamptz, completed_at timestamptz, owner_user_id uuid NOT NULL DEFAULT auth.uid(), source text NOT NULL DEFAULT ''human'''),
('lead_sources',false,'key text NOT NULL, label text NOT NULL, authorized boolean NOT NULL DEFAULT false, legal_basis text, UNIQUE(organization_id,key)'),
('leads',false,'person_id uuid, company_id uuid, source_id uuid NOT NULL, status text NOT NULL DEFAULT ''draft'', fit_score smallint, interest_score smallint, ability_score smallint, urgency_score smallint, interaction_score smallint, score smallint, score_status text NOT NULL DEFAULT ''sem_dados'', score_reason text, owner_user_id uuid NOT NULL DEFAULT auth.uid(), next_action text, CHECK(num_nonnulls(person_id,company_id)<=1), CHECK(fit_score BETWEEN 0 AND 100), CHECK(interest_score BETWEEN 0 AND 100), CHECK(ability_score BETWEEN 0 AND 100), CHECK(urgency_score BETWEEN 0 AND 100), CHECK(interaction_score BETWEEN 0 AND 100), CHECK(score BETWEEN 0 AND 100)'),
('lead_scores',true,'lead_id uuid NOT NULL, snapshot jsonb NOT NULL DEFAULT ''{}'', reasons jsonb NOT NULL DEFAULT ''[]'', computed_at timestamptz NOT NULL DEFAULT now(), model_version text NOT NULL'),
('pipeline_stages',false,'key text NOT NULL, label text NOT NULL, position integer NOT NULL CHECK(position>0), active boolean NOT NULL DEFAULT true, UNIQUE(organization_id,key), UNIQUE(organization_id,position)'),
('opportunities',false,'lead_id uuid, person_id uuid, company_id uuid, title text NOT NULL, stage_id uuid NOT NULL, amount_cents bigint NOT NULL DEFAULT 0 CHECK(amount_cents>=0), currency text NOT NULL DEFAULT ''BRL'', probability numeric(5,2) NOT NULL DEFAULT 0 CHECK(probability BETWEEN 0 AND 100), expected_close_date date, owner_user_id uuid NOT NULL DEFAULT auth.uid(), next_activity_at timestamptz, loss_reason text, won_at timestamptz, lost_at timestamptz'),
('opportunity_moves',true,'opportunity_id uuid NOT NULL, from_stage_id uuid, to_stage_id uuid NOT NULL, actor uuid NOT NULL DEFAULT auth.uid(), approval_id uuid'),
('products',false,'sku text NOT NULL, name text NOT NULL, description text NOT NULL DEFAULT '''', category text, unit text NOT NULL DEFAULT ''un'', active boolean NOT NULL DEFAULT true, rules jsonb NOT NULL DEFAULT ''{}'', UNIQUE(organization_id,sku)'),
('price_tables',false,'name text NOT NULL, valid_from timestamptz NOT NULL DEFAULT now(), valid_until timestamptz, currency text NOT NULL DEFAULT ''BRL'', active boolean NOT NULL DEFAULT true'),
('price_items',false,'price_table_id uuid NOT NULL, product_id uuid NOT NULL, amount_cents bigint NOT NULL CHECK(amount_cents>=0), min_qty numeric(12,3) NOT NULL DEFAULT 1 CHECK(min_qty>0), max_discount_pct numeric(5,2) NOT NULL DEFAULT 0 CHECK(max_discount_pct BETWEEN 0 AND 100), UNIQUE(organization_id,price_table_id,product_id)'),
('commercial_approvals',false,'action text NOT NULL CHECK(action IN (''export'',''delete'',''discount'',''merge'',''permissions'')), entity_type text NOT NULL, entity_id uuid NOT NULL, params_hash text NOT NULL CHECK(params_hash ~ ''^[a-f0-9]{64}$''), status text NOT NULL DEFAULT ''pending'' CHECK(status IN (''pending'',''approved'',''denied'',''used'',''expired'')), requested_by uuid NOT NULL DEFAULT auth.uid(), decided_by uuid, expires_at timestamptz NOT NULL, decided_at timestamptz, used_at timestamptz'),
('approval_events',true,'approval_id uuid NOT NULL, actor uuid NOT NULL DEFAULT auth.uid(), event text NOT NULL CHECK(event IN (''requested'',''approved'',''denied'',''used'',''expired''))'),
('proposals',false,'opportunity_id uuid NOT NULL, customer_id uuid NOT NULL, customer_kind text NOT NULL DEFAULT ''person'' CHECK(customer_kind IN (''person'',''company'')), version integer NOT NULL DEFAULT 1 CHECK(version>0), status text NOT NULL DEFAULT ''draft'', valid_until timestamptz, subtotal_cents bigint NOT NULL DEFAULT 0 CHECK(subtotal_cents>=0), discount_cents bigint NOT NULL DEFAULT 0 CHECK(discount_cents>=0), tax_cents bigint NOT NULL DEFAULT 0 CHECK(tax_cents>=0), total_cents bigint NOT NULL DEFAULT 0 CHECK(total_cents>=0), currency text NOT NULL DEFAULT ''BRL'', payment_terms text NOT NULL DEFAULT '''', approval_id uuid, owner_user_id uuid NOT NULL DEFAULT auth.uid()'),
('proposal_items',false,'proposal_id uuid NOT NULL, product_id uuid NOT NULL, price_item_id uuid NOT NULL, description text NOT NULL DEFAULT '''', qty numeric(12,3) NOT NULL DEFAULT 1 CHECK(qty>0), unit_price_cents bigint NOT NULL CHECK(unit_price_cents>=0), discount_pct numeric(5,2) NOT NULL DEFAULT 0 CHECK(discount_pct BETWEEN 0 AND 100), tax_pct numeric(5,2) NOT NULL DEFAULT 0 CHECK(tax_pct BETWEEN 0 AND 100), approval_id uuid, owner_user_id uuid NOT NULL DEFAULT auth.uid()'),
('proposal_versions',true,'proposal_id uuid NOT NULL, snapshot jsonb NOT NULL, version integer NOT NULL CHECK(version>0), actor uuid NOT NULL DEFAULT auth.uid(), UNIQUE(organization_id,proposal_id,version)'),
('orders',false,'proposal_id uuid NOT NULL, amount_cents bigint NOT NULL DEFAULT 0 CHECK(amount_cents>=0), currency text NOT NULL DEFAULT ''BRL'', paid_at timestamptz, status text NOT NULL DEFAULT ''draft'', owner_user_id uuid NOT NULL DEFAULT auth.uid()'),
('order_items',false,'order_id uuid NOT NULL, product_id uuid NOT NULL, description text NOT NULL DEFAULT '''', qty numeric(12,3) NOT NULL CHECK(qty>0), unit_price_cents bigint NOT NULL CHECK(unit_price_cents>=0), amount_cents bigint NOT NULL CHECK(amount_cents>=0), owner_user_id uuid NOT NULL DEFAULT auth.uid()'),
('conversations',false,'contact_id uuid NOT NULL, channel text NOT NULL, subject text, status text NOT NULL DEFAULT ''open'', priority text NOT NULL DEFAULT ''normal'', assignee_user_id uuid NOT NULL DEFAULT auth.uid(), agent_id text, last_message_at timestamptz, owner_user_id uuid NOT NULL DEFAULT auth.uid()'),
('message_templates',false,'channel text NOT NULL, key text NOT NULL, body text NOT NULL, variables text[] NOT NULL DEFAULT ''{}'', active boolean NOT NULL DEFAULT false, approved_at timestamptz, UNIQUE(organization_id,channel,key)'),
('messages',false,'conversation_id uuid NOT NULL, direction text NOT NULL DEFAULT ''draft'' CHECK(direction IN (''draft'',''inbound'')), body text NOT NULL, template_id uuid, sent_at timestamptz, delivered_at timestamptz, approved_by uuid, source_id uuid, owner_user_id uuid NOT NULL DEFAULT auth.uid(), CHECK(direction<>''draft'' OR (sent_at IS NULL AND delivered_at IS NULL))'),
('workflows',false,'key text NOT NULL, trigger text NOT NULL, conditions jsonb NOT NULL DEFAULT ''{}'', steps jsonb NOT NULL DEFAULT ''[]'', active boolean NOT NULL DEFAULT false, version integer NOT NULL DEFAULT 1 CHECK(version>0), max_attempts integer NOT NULL DEFAULT 3 CHECK(max_attempts BETWEEN 1 AND 10), UNIQUE(organization_id,key)'),
('workflow_runs',false,'workflow_id uuid NOT NULL, trigger_ref text NOT NULL, status text NOT NULL DEFAULT ''pending'' CHECK(status IN (''pending'',''running'',''completed'',''failed'',''blocked'')), attempts integer NOT NULL DEFAULT 0, max_attempts integer NOT NULL DEFAULT 3 CHECK(max_attempts BETWEEN 1 AND 10), started_at timestamptz, finished_at timestamptz, error_summary text, CHECK(attempts BETWEEN 0 AND max_attempts)'),
('workflow_steps',false,'run_id uuid NOT NULL, step text NOT NULL, status text NOT NULL DEFAULT ''pending'' CHECK(status IN (''pending'',''running'',''completed'',''failed'',''blocked'')), actor uuid NOT NULL DEFAULT auth.uid(), detail jsonb NOT NULL DEFAULT ''{}'', attempts integer NOT NULL DEFAULT 0, max_attempts integer NOT NULL DEFAULT 3 CHECK(max_attempts BETWEEN 1 AND 10), error_summary text, CHECK(attempts BETWEEN 0 AND max_attempts)'),
('consent_events',true,'data_subject_ref uuid NOT NULL, subject_kind text NOT NULL CHECK(subject_kind IN (''person'',''company'')), purpose text NOT NULL, legal_basis text NOT NULL, channel text, granted_at timestamptz, revoked_at timestamptz, source text NOT NULL, evidence_ref text, CHECK(num_nonnulls(granted_at,revoked_at)=1)'),
('data_subject_requests',false,'data_subject_ref uuid NOT NULL, subject_kind text NOT NULL CHECK(subject_kind IN (''person'',''company'')), kind text NOT NULL CHECK(kind IN (''acesso'',''correcao'',''exclusao'',''oposicao'',''portabilidade'')), status text NOT NULL DEFAULT ''pending'', due_at timestamptz NOT NULL, resolved_at timestamptz, actor uuid NOT NULL DEFAULT auth.uid()'),
('retention_policies',false,'entity_type text NOT NULL, retention_days integer NOT NULL CHECK(retention_days>0), basis text NOT NULL, active boolean NOT NULL DEFAULT false, UNIQUE(organization_id,entity_type)'),
('forecasts',false,'scope text NOT NULL, period text NOT NULL, value_cents bigint, currency text NOT NULL DEFAULT ''BRL'', confidence numeric(5,4) NOT NULL DEFAULT 0 CHECK(confidence BETWEEN 0 AND 1), inputs jsonb NOT NULL DEFAULT ''{}'', limitations text NOT NULL, computed_at timestamptz NOT NULL DEFAULT now(), status text NOT NULL DEFAULT ''sem_dados'' CHECK(status IN (''sem_dados'',''ready'')), CHECK(status<>''sem_dados'' OR value_cents IS NULL), CHECK(status<>''ready'' OR (inputs<>''{}''::jsonb AND value_cents IS NOT NULL))'),
('activity_log',true,'run_id uuid NOT NULL DEFAULT gen_random_uuid(), actor uuid NOT NULL DEFAULT auth.uid(), action text NOT NULL, entity_type text NOT NULL, entity_id uuid NOT NULL, summary text NOT NULL, ts_exact numeric NOT NULL DEFAULT extract(epoch FROM clock_timestamp()), result text NOT NULL DEFAULT ''ok'''),
('commercial_audit_events',true,'run_id uuid NOT NULL DEFAULT gen_random_uuid(), actor uuid NOT NULL DEFAULT auth.uid(), action text NOT NULL, entity_type text NOT NULL, entity_id uuid NOT NULL, summary text NOT NULL, ts_exact numeric NOT NULL DEFAULT extract(epoch FROM clock_timestamp()), result text NOT NULL DEFAULT ''ok'', prev_hash text NOT NULL, hash text NOT NULL')
) AS spec(name,immutable,columns)
LOOP
 base := 'id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES public.organizations(id), created_at timestamptz NOT NULL DEFAULT now(), created_by uuid DEFAULT auth.uid(), UNIQUE(organization_id,id), ';
 IF NOT t.immutable THEN base := base || 'updated_at timestamptz NOT NULL DEFAULT now(), '; END IF;
 EXECUTE format('CREATE TABLE public.%I (%s%s)',t.name,base,t.columns);
 IF t.immutable OR t.name='commercial_approvals' THEN
  EXECUTE format('GRANT SELECT ON public.%I TO authenticated',t.name);
 ELSE
  EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated',t.name);
 END IF;
 EXECUTE format('GRANT ALL ON public.%I TO service_role',t.name);
 EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t.name);
END LOOP;
END $schema$;

DO $refs$
DECLARE r record; t record; c record;
BEGIN
FOR r IN SELECT * FROM (VALUES
('contacts','person_id','people'),('contacts','company_id','companies'),('addresses','person_id','people'),('addresses','company_id','companies'),('entity_tags','tag_id','tags'),('leads','person_id','people'),('leads','company_id','companies'),('leads','source_id','lead_sources'),('lead_scores','lead_id','leads'),('opportunities','lead_id','leads'),('opportunities','person_id','people'),('opportunities','company_id','companies'),('opportunities','stage_id','pipeline_stages'),('opportunity_moves','opportunity_id','opportunities'),('opportunity_moves','from_stage_id','pipeline_stages'),('opportunity_moves','to_stage_id','pipeline_stages'),('opportunity_moves','approval_id','commercial_approvals'),('price_items','price_table_id','price_tables'),('price_items','product_id','products'),('approval_events','approval_id','commercial_approvals'),('proposals','opportunity_id','opportunities'),('proposals','approval_id','commercial_approvals'),('proposal_items','proposal_id','proposals'),('proposal_items','product_id','products'),('proposal_items','price_item_id','price_items'),('proposal_items','approval_id','commercial_approvals'),('proposal_versions','proposal_id','proposals'),('orders','proposal_id','proposals'),('order_items','order_id','orders'),('order_items','product_id','products'),('conversations','contact_id','contacts'),('messages','conversation_id','conversations'),('messages','template_id','message_templates'),('messages','source_id','lead_sources'),('workflow_runs','workflow_id','workflows'),('workflow_steps','run_id','workflow_runs')
) AS refs(tbl,col,parent)
LOOP
 EXECUTE format('ALTER TABLE public.%I ADD FOREIGN KEY (organization_id,%I) REFERENCES public.%I(organization_id,id)',r.tbl,r.col,r.parent);
END LOOP;
FOR t IN SELECT table_name FROM information_schema.columns WHERE table_schema='public' AND column_name='organization_id'
LOOP
 FOR c IN SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name=t.table_name AND column_name IN ('organization_id','lead_id','opportunity_id','contact_id','conversation_id','proposal_id','created_at','entity_id','owner_user_id','user_id')
 LOOP
  EXECUTE format('CREATE INDEX ON public.%I (%I)',t.table_name,c.column_name);
 END LOOP;
END LOOP;
END $refs$;
COMMENT ON TABLE public.commercial_audit_events IS 'Tenant commercial audit, separate from immutable legacy operator audit_events; no raw prompt, response, message body or secrets.';
COMMENT ON TABLE public.commercial_approvals IS 'Tenant-scoped human approvals; legacy operator approvals remain unchanged.';
COMMENT ON COLUMN public.people.document_token IS 'Server HMAC only; tokenization not exposed during Phase 2. Never CPF/CNPJ plaintext.';
COMMENT ON COLUMN public.companies.document_token IS 'Server HMAC only; tokenization not exposed during Phase 2. Never CPF/CNPJ plaintext.';
COMMENT ON COLUMN public.memberships.user_id IS 'Plain auth identity UUID, intentionally no FK to managed auth.users; validate identity in server provisioning.';