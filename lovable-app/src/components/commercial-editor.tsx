import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { saveCommercialRecord } from "@/lib/api/commercial.functions";
import { commercialRecordSchema, parseMoney } from "@/lib/core/commercial";
import type { CommercialWorkspaceData } from "@/lib/commercialQueries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LoaderCircle, Save } from "lucide-react";
import { toast } from "sonner";

export type EditorKind = "person" | "company" | "opportunity" | "product" | "proposal" | "conversation" | "workflow" | "note";
type Field = { key:string; label:string; type?:string; optional?:boolean; options?:{id:string;label:string}[] };
export const editorTitles: Record<EditorKind,string> = { person:"Novo cliente",company:"Nova empresa",opportunity:"Nova oportunidade",product:"Novo produto comercial",proposal:"Nova proposta",conversation:"Novo atendimento",workflow:"Nova automação em rascunho",note:"Nova anotação" };

export function Choice({ label, value, options, onChange, id }: {label:string;value:string;options:{id:string;label:string}[];onChange:(v:string)=>void;id:string}) {
  return <div className="min-w-0 space-y-2"><Label htmlFor={id}>{label}</Label><Select value={value} onValueChange={onChange}><SelectTrigger id={id} className="min-h-11 w-full"><SelectValue placeholder="Selecione" /></SelectTrigger><SelectContent>{options.map(o=><SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>)}</SelectContent></Select></div>;
}

export function CommercialEditor({ kind, data, onClose, entity }: {kind:EditorKind;data:CommercialWorkspaceData;onClose:()=>void;entity?:{type:"people"|"conversations";id:string}}) {
  const [values,setValues]=useState<Record<string,string>>({amount_cents:"0,00",probability:"0",max_discount_pct:"0",tax_pct:"0",qty:"1",discount_pct:"0",priority:"normal",channel:"internal"});
  const [error,setError]=useState("");
  const client=useQueryClient();const save=useServerFn(saveCommercialRecord);
  const mutation=useMutation({mutationFn:save,onSuccess:async()=>{await client.invalidateQueries({queryKey:["commercial"]});toast.success("Registro salvo e auditado.");onClose();},onError:e=>setError(e.message)});
  const people=data.people.map(p=>({id:p.id,label:p.display_name}));
  const fields:Record<EditorKind,Field[]>={
    person:[{key:"name",label:"Nome completo"},{key:"email",label:"E-mail",type:"email",optional:true}],
    company:[{key:"name",label:"Razão social"},{key:"segment",label:"Segmento",optional:true},{key:"website",label:"Site",type:"url",optional:true}],
    opportunity:[{key:"title",label:"Oportunidade"},{key:"person_id",label:"Cliente",options:people},{key:"stage_id",label:"Etapa",options:data.stages.map(s=>({id:s.id,label:s.label}))},{key:"amount_cents",label:"Valor estimado (R$)",type:"money"},{key:"probability",label:"Probabilidade (%)",type:"number"},{key:"expected_close_date",label:"Previsão de fechamento",type:"date",optional:true}],
    product:[{key:"name",label:"Nome"},{key:"sku",label:"SKU"},{key:"category",label:"Categoria",optional:true},{key:"description",label:"Descrição",type:"textarea",optional:true},{key:"amount_cents",label:"Preço (R$)",type:"money"},{key:"max_discount_pct",label:"Desconto máximo (%)",type:"number"},{key:"tax_pct",label:"Imposto (%)",type:"number"},{key:"payment_terms",label:"Condições de pagamento",optional:true}],
    proposal:[{key:"opportunity_id",label:"Oportunidade",options:data.opportunities.filter(o=>o.person_id).map(o=>({id:o.id,label:o.title}))},{key:"price_item_id",label:"Produto ou serviço / preço",options:data.prices.map(p=>({id:p.id,label:`${data.products.find(x=>x.id===p.product_id)?.name ?? "Produto"} · R$ ${(p.amount_cents/100).toFixed(2)}`}))},{key:"qty",label:"Quantidade",type:"number"},{key:"discount_pct",label:"Desconto (%)",type:"number"}],
    conversation:[{key:"subject",label:"Assunto"},{key:"contact_id",label:"Contato",options:data.contacts.map(c=>({id:c.id,label:c.value}))},{key:"channel",label:"Canal",options:[{id:"internal",label:"Interno"},{id:"email",label:"E-mail"},{id:"phone",label:"Telefone"},{id:"whatsapp",label:"WhatsApp (sem envio)"}]},{key:"priority",label:"Prioridade",options:[{id:"low",label:"Baixa"},{id:"normal",label:"Normal"},{id:"high",label:"Alta"},{id:"urgent",label:"Urgente"}]}],
    workflow:[{key:"key",label:"Identificador"},{key:"trigger",label:"Evento de referência"}],
    note:[{key:"body",label:"Anotação interna",type:"textarea"}],
  };
  function submit(e:FormEvent){e.preventDefault();setError("");if(!data.org)return;
    const record:Record<string,unknown>={kind};
    try{
      for(const field of fields[kind]){const value=values[field.key] ?? "";record[field.key]=field.type==="money"?parseMoney(value):field.type==="number"?Number(value):value;}
      if(kind==="note"){if(!entity)throw new Error("Selecione um registro.");record['entity_type']=entity.type;record['entity_id']=entity.id;}
      mutation.mutate({data:{org:data.org,record:commercialRecordSchema.parse(record)}});
    }catch(err){setError(err instanceof Error ? (err.name==="ZodError"?"Confira os campos obrigatórios e os valores informados.":err.message):"Dados inválidos.");}
  }
  return <Dialog open onOpenChange={open=>{if(!open&&!mutation.isPending)onClose();}}><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogTitle>{editorTitles[kind]}</DialogTitle><DialogDescription>{kind==="proposal"?"Rascunho interno. Preços e limites da tabela comercial; nenhum pedido ou cobrança.":kind==="product"?"Cadastro interno para propostas. Não altera produtos da sua Shopify.":kind==="workflow"?"Registro de planejamento; execução externa permanece bloqueada.":"Dados da organização selecionada."}</DialogDescription><form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">{fields[kind].map(field=>field.options?<Choice key={field.key} id={`editor-${field.key}`} label={field.label} value={values[field.key] ?? ""} options={field.options} onChange={v=>setValues(prev=>({...prev,[field.key]:v}))}/>:<div key={field.key} className={field.type==="textarea"?"space-y-2 sm:col-span-2":"min-w-0 space-y-2"}><Label htmlFor={`editor-${field.key}`}>{field.label}</Label>{field.type==="textarea"?<Textarea id={`editor-${field.key}`} value={values[field.key] ?? ""} maxLength={5000} required={!field.optional} onChange={e=>setValues(prev=>({...prev,[field.key]:e.target.value}))}/>:<Input id={`editor-${field.key}`} type={field.type==="money"?"text":field.type ?? "text"} inputMode={field.type==="money"?"decimal":undefined} min={field.type==="number"?0:undefined} step={field.type==="number"?"any":undefined} value={values[field.key] ?? ""} required={!field.optional} maxLength={field.type==="number"?undefined:500} onChange={e=>setValues(prev=>({...prev,[field.key]:e.target.value}))}/>}</div>)}{error?<p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>:null}<div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>Cancelar</Button><Button disabled={mutation.isPending} type="submit">{mutation.isPending?<LoaderCircle className="animate-spin"/>:<Save/>}Salvar</Button></div></form></DialogContent></Dialog>;
}