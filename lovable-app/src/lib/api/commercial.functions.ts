import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireOperator } from "./operator";
import { commercialSectionSchema, commercialRecordSchema, validateDocument, attachmentPath, ATTACHMENT_MAX_BYTES, ATTACHMENT_MIMES, SIGNED_ATTACHMENT_SECONDS } from "@/lib/core/commercial";
import { tenant, commercialError, saveRecord, commercialInsights } from "@/lib/server/commercial.server";
import { activityInput } from "@/lib/core/followUp";
import { REGISTRY } from "@/lib/core/toolRegistry";
import { usdcReceiptInput, usdcWalletInput } from "@/lib/core/usdc";

const orgInput = z.object({ org: z.string().uuid() }).strict();
export const commercialWorkspace = createServerFn({ method: "GET" }).middleware([requireOperator])
  .inputValidator(z.object({ org: z.string().uuid().optional(), section: commercialSectionSchema }))
  .handler(async ({ data, context }) => {
    const organizations = await context.supabase.from("organizations").select("id,name,slug").eq("active", true).order("name");
    commercialError(organizations.error);
    const org = data.org ?? organizations.data?.[0]?.id;
    const empty = { organizations: organizations.data ?? [], org: org ?? null, role: null as string | null, people: [], companies: [], contacts: [], stages: [], opportunities: [], products: [], prices: [], proposals: [], items: [], conversations: [], notes: [], attachments: [], approvals: [], workflows: [], documents: [], events: [], grants: [], activities: [], usdcWallet: null, usdcReceipts: [], now: Date.now() };
    if (!org) return empty;
    const db = context.supabase;
    const role = await tenant(db, context.userId, org);
    // Reads run in groups of at most six: the deployed Worker has six outbound slots.
    const first = await Promise.all([
      db.from("people").select("id,display_name,created_at,consent_status").eq("organization_id",org).order("created_at",{ascending:false}).limit(200),
      db.from("companies").select("id,name,segment,website").eq("organization_id",org).limit(200),
      db.from("contacts").select("id,person_id,kind,value,opted_out").eq("organization_id",org).limit(200),
      db.from("pipeline_stages").select("id,key,label,position").eq("organization_id",org).order("position"),
      db.from("opportunities").select("id,title,person_id,stage_id,amount_cents,probability,expected_close_date,loss_reason,updated_at,next_activity_at").eq("organization_id",org).order("created_at",{ascending:false}).limit(200),
      db.from("products").select("id,name,sku,category,description,active").eq("organization_id",org).limit(200),
    ]);
    const second = await Promise.all([
      db.from("price_items").select("id,product_id,amount_cents,max_discount_pct,tax_pct,min_qty").eq("organization_id",org).limit(200),
      db.from("proposals").select("id,opportunity_id,customer_id,status,version,total_cents,subtotal_cents,discount_cents,tax_cents").eq("organization_id",org).order("created_at",{ascending:false}).limit(200),
      db.from("proposal_items").select("id,proposal_id,product_id,qty,unit_price_cents,discount_pct").eq("organization_id",org).limit(200),
      db.from("conversations").select("id,subject,status,priority,contact_id,channel,last_message_at").eq("organization_id",org).order("created_at",{ascending:false}).limit(200),
      db.from("notes").select("id,entity_type,entity_id,body,created_at").eq("organization_id",org).order("created_at",{ascending:false}).limit(200),
      db.from("attachments").select("id,entity_id,mime,size_bytes,created_at").eq("organization_id",org).limit(200),
    ]);
    const third = await Promise.all([
      db.from("commercial_approvals").select("id,action,status,expires_at,entity_type,entity_id").eq("organization_id",org).order("created_at",{ascending:false}).limit(100),
      db.from("workflows").select("id,key,trigger,active,max_attempts").eq("organization_id",org).limit(200),
      db.from("commercial_documents").select("id,person_id,last4,kind").eq("organization_id",org).limit(200),
      db.from("commercial_audit_events").select("id,action,entity_type,result,created_at,hash,prev_hash").eq("organization_id",org).order("ts_exact",{ascending:false}).limit(50),
      db.from("activities").select("id,entity_type,entity_id,kind,subject,body,due_at,completed_at,created_at").eq("organization_id",org).order("created_at",{ascending:false}).limit(200),
      db.from("agent_grants").select("id,agent_id,actions,active").eq("organization_id",org).limit(100),
    ]);
    const fourth = await Promise.all([
      db.from("usdc_wallets").select("organization_id,network,address,updated_at").eq("organization_id",org).maybeSingle(),
      db.from("usdc_receipts").select("id,proposal_id,network,wallet_address,amount_micros,transaction_hash,confirmed_at").eq("organization_id",org).order("created_at",{ascending:false}).limit(200),
    ]);
    for (const result of [...first,...second,...third,...fourth]) commercialError(result.error);
    return { organizations: organizations.data ?? [], org, role,
      people:first[0].data ?? [], companies:first[1].data ?? [], contacts:first[2].data ?? [], stages:first[3].data ?? [], opportunities:first[4].data ?? [], products:first[5].data ?? [],
      prices:second[0].data ?? [], proposals:second[1].data ?? [], items:second[2].data ?? [], conversations:second[3].data ?? [], notes:second[4].data ?? [], attachments:second[5].data ?? [],
      approvals:third[0].data ?? [], workflows:third[1].data ?? [], documents:third[2].data ?? [], events:third[3].data ?? [], activities:third[4].data ?? [], grants:third[5].data ?? [], usdcWallet:fourth[0].data ?? null, usdcReceipts:fourth[1].data ?? [], now:Date.now(),
    };
  });

export const createCommercialOrganization = createServerFn({ method:"POST" }).middleware([requireOperator])
  .inputValidator(z.object({ name:z.string().trim().min(1).max(120), slug:z.string().regex(/^[a-z0-9][a-z0-9-]{1,79}$/) }).strict())
  .handler(async ({data,context}) => { const r=await context.supabase.rpc("commercial_create_organization",{p_name:data.name,p_slug:data.slug}); commercialError(r.error); return {id:r.data}; });

export const saveCommercialRecord = createServerFn({ method:"POST" }).middleware([requireOperator])
  .inputValidator(z.object({org:z.string().uuid(),record:commercialRecordSchema}).strict())
  .handler(async ({data,context}) => { await tenant(context.supabase,context.userId,data.org,true); return {id:await saveRecord(context.supabase,data.record,data.org)}; });

export const requestCommercialApproval = createServerFn({method:"POST"}).middleware([requireOperator])
  .inputValidator(z.object({org:z.string().uuid(),action:z.enum(["export","agent"])}).strict())
  .handler(async ({data,context})=> {
    await tenant(context.supabase,context.userId,data.org,true);
    const spec=Object.values(REGISTRY).find(s=>s.group==="commercial");
    if (!spec?.agent) throw new Error("Agente indisponível.");
    const params=data.action==="agent" ? {table:"agent_grants",agent_id:spec.agent,actions:["pipeline.read"],autonomy:"assistido",active:true} : {};
    const r=await context.supabase.rpc("commercial_request_approval",{p_org:data.org,p_action:data.action==="agent"?"permissions":"export",p_entity_type:"organizations",p_entity_id:data.org,p_params:params});
    commercialError(r.error); return {id:r.data};
  });
export const decideCommercialApproval = createServerFn({method:"POST"}).middleware([requireOperator])
  .inputValidator(z.object({org:z.string().uuid(),id:z.string().uuid(),approve:z.boolean(),confirm:z.literal("SIM")}).strict())
  .handler(async ({data,context})=>{ await tenant(context.supabase,context.userId,data.org,true); const r=await context.supabase.rpc("commercial_decide_approval",{p_org:data.org,p_id:data.id,p_approve:data.approve,p_confirm:data.confirm}); commercialError(r.error); return {status:r.data}; });

export const enableCommercialAgent = createServerFn({method:"POST"}).middleware([requireOperator]).inputValidator(orgInput)
  .handler(async ({data,context})=>{
    await tenant(context.supabase,context.userId,data.org,true);
    const spec=Object.values(REGISTRY).find(s=>s.group==="commercial");
    if(!spec?.agent) throw new Error("Agente indisponível.");
    const r=await context.supabase.from("agent_grants").insert({organization_id:data.org,agent_id:spec.agent,actions:["pipeline.read"],autonomy:"assistido",active:true}); commercialError(r.error); return {ok:true};
  });
export const analyzeCommercialPipeline = createServerFn({method:"POST"}).middleware([requireOperator]).inputValidator(orgInput)
  .handler(async ({data,context})=>{await tenant(context.supabase,context.userId,data.org,true);return commercialInsights(context.supabase,data.org);});

export const protectCommercialDocument = createServerFn({method:"POST"}).middleware([requireOperator])
  .inputValidator(z.object({org:z.string().uuid(),person:z.string().uuid(),document:z.string().min(11).max(24)}).strict())
  .handler(async ({data,context})=>{
    await tenant(context.supabase,context.userId,data.org,true);
    const person=await context.supabase.from("people").select("id").eq("organization_id",data.org).eq("id",data.person).maybeSingle();
    commercialError(person.error); if(!person.data) throw new Error("Pessoa indisponível.");
    const {digits,kind}=validateDocument(data.document);
    const secret=process.env['COMMERCIAL_DOCUMENT_HMAC_KEY'];
    if(!secret) throw new Error("Proteção de documentos indisponível. Nenhum documento foi salvo.");
    const encoder=new TextEncoder();
    const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
    const signed=await crypto.subtle.sign("HMAC",key,encoder.encode(`${data.org}:${kind}:${digits}`));
    const token=Array.from(new Uint8Array(signed),v=>v.toString(16).padStart(2,"0")).join("");
    const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
    const r=await supabaseAdmin.rpc("commercial_store_document",{p_org:data.org,p_actor:context.userId,p_person:data.person,p_token:token,p_last4:digits.slice(-4),p_kind:kind});
    commercialError(r.error); return {last4:digits.slice(-4),kind};
  });

export const uploadCommercialAttachment = createServerFn({method:"POST"}).middleware([requireOperator])
  .inputValidator((input:FormData)=> {
    if(!(input instanceof FormData)) throw new Error("Arquivo inválido.");
    const file=input.get("file");
    if(!(file instanceof File)||file.size===0||file.size>ATTACHMENT_MAX_BYTES||!ATTACHMENT_MIMES.some(m=>m===file.type)) throw new Error("Envie PDF, PNG, JPEG ou TXT de até 10 MB.");
    return {org:z.string().uuid().parse(input.get("org")),person:z.string().uuid().parse(input.get("person")),file};
  })
  .handler(async ({data,context})=>{
    await tenant(context.supabase,context.userId,data.org,true);
    const p=await context.supabase.from("people").select("id").eq("organization_id",data.org).eq("id",data.person).maybeSingle();
    commercialError(p.error);if(!p.data)throw new Error("Pessoa indisponível.");
    const path=attachmentPath(data.org,context.userId,crypto.randomUUID());
    const storage=context.supabase.storage.from("commercial-attachments");
    const up=await storage.upload(path,data.file,{contentType:data.file.type,upsert:false});commercialError(up.error);
    const r=await context.supabase.from("attachments").insert({organization_id:data.org,entity_type:"people",entity_id:data.person,storage_path:path,mime:data.file.type,size_bytes:data.file.size,uploaded_by:context.userId,owner_user_id:context.userId}).select("id").single();
    if(r.error){ await storage.remove([path]); commercialError(r.error); }
    return {id:r.data?.id};
  });
export const commercialAttachmentLink = createServerFn({method:"POST"}).middleware([requireOperator])
  .inputValidator(z.object({org:z.string().uuid(),id:z.string().uuid()}).strict())
  .handler(async ({data,context})=>{
    await tenant(context.supabase,context.userId,data.org);
    const a=await context.supabase.from("attachments").select("storage_path").eq("organization_id",data.org).eq("id",data.id).maybeSingle();commercialError(a.error);
    if(!a.data) throw new Error("Arquivo indisponível.");
    const r=await context.supabase.storage.from("commercial-attachments").createSignedUrl(a.data.storage_path,SIGNED_ATTACHMENT_SECONDS,{download:true});commercialError(r.error);
    return {url:r.data?.signedUrl ?? null,expiresIn:SIGNED_ATTACHMENT_SECONDS};
  });
export const exportCommercialData = createServerFn({method:"POST"}).middleware([requireOperator])
  .inputValidator(z.object({org:z.string().uuid(),confirm:z.literal("SIM")}).strict())
  .handler(async ({data,context})=>{
    await tenant(context.supabase,context.userId,data.org,true);
    // Consume permission before extracting any record. Export intentionally excludes documents, contacts and attachment links.
    const auth=await context.supabase.rpc("commercial_authorize_export",{p_org:data.org,p_confirm:data.confirm});commercialError(auth.error);
    const db=context.supabase;
    const tables=["people","companies","opportunities","products","proposals"] as const;
    const output:Record<string,unknown[]>={};
    const columns={people:"id,display_name,created_at",companies:"id,name,segment",opportunities:"id,title,amount_cents,stage_id",products:"id,sku,name,category",proposals:"id,status,total_cents,version"};
    for(const table of tables){
      const rows:unknown[]=[];
      for(let offset=0;;offset+=500){
        const r=await db.from(table).select(columns[table]).eq("organization_id",data.org).order("id").range(offset,offset+499);commercialError(r.error);
        rows.push(...(r.data ?? []));
        if((r.data?.length ?? 0)<500)break;
        if(rows.length>=10000) throw new Error("Exportação excede 10 mil registros. Divida os dados antes de solicitar nova aprovação.");
      }
      output[table]=rows;
    }
    return {audit:auth.data,contents:JSON.stringify({exportedAt:new Date().toISOString(),organization_id:data.org,scope:"CRM, oportunidades, catálogo e propostas; sem documentos ou contatos",data:output},null,2)};
  });
export const saveUsdcWallet = createServerFn({method:"POST"}).middleware([requireOperator])
  .inputValidator(usdcWalletInput)
  .handler(async({data,context})=>{
    await tenant(context.supabase,context.userId,data.org,true);
    const result=await context.supabase.rpc("commercial_set_usdc_wallet",{p_org:data.org,p_network:data.network,p_address:data.address,p_confirm:data.confirm});
    commercialError(result.error);
    return {id:result.data};
  });

export const confirmUsdcReceipt = createServerFn({method:"POST"}).middleware([requireOperator])
  .inputValidator(usdcReceiptInput)
  .handler(async({data,context})=>{
    await tenant(context.supabase,context.userId,data.org,true);
    const result=await context.supabase.rpc("commercial_confirm_usdc_receipt",{p_org:data.org,...(data.proposal?{p_proposal:data.proposal}:{}),p_amount_micros:data.amountMicros,p_transaction_hash:data.transactionHash,p_confirm:data.confirm});
    commercialError(result.error);
    return {id:result.data};
  });

export const saveCommercialActivity = createServerFn({method:"POST"}).middleware([requireOperator])
  .inputValidator(z.object({org:z.string().uuid(),record:activityInput}).strict())
  .handler(async({data,context})=>{
    await tenant(context.supabase,context.userId,data.org,true);
    const db=context.supabase; const r=data.record;
    if(r.kind==="complete") {
      const saved=await db.from("activities").update({completed_at:new Date().toISOString()}).eq("organization_id",data.org).eq("id",r.id).eq("kind","task").is("completed_at",null).select("id").single();
      commercialError(saved.error);return {id:saved.data?.id};
    }
    const person=await db.from("people").select("id").eq("organization_id",data.org).eq("id",r.person).single();commercialError(person.error);
    if(!person.data)throw new Error("Cliente indisponível.");
    const saved=await db.from("activities").insert({organization_id:data.org,entity_type:"people",entity_id:r.person,kind:r.kind,subject:r.subject,body:r.body,source:"human",owner_user_id:context.userId,...(r.kind==="contact"?{completed_at:new Date().toISOString()}:{due_at:r.due_at})}).select("id").single();
    commercialError(saved.error);return {id:saved.data?.id};
  });
