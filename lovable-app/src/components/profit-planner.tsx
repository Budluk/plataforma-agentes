import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Calculator, FileText, Save } from "lucide-react";
import { calculateProfit, prepareService, type ProfitInput } from "@/lib/core/profitability";
import { commercialMoney, parseMoney } from "@/lib/core/commercial";
import { saveCommercialRecord } from "@/lib/api/commercial.functions";
import type { CommercialWorkspaceData } from "@/lib/commercialQueries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

const moneyFields = [
  ["price", "Preço antes do desconto (R$)"], ["cost", "Custo do produto / materiais (R$)"],
  ["discount", "Desconto em reais (R$)"], ["freight", "Frete pago por você (R$)"],
  ["other", "Outros custos por venda (R$)"], ["overhead", "Custos fixos alocados por venda (R$)"],
] as const;
export function ProfitPlanner({ service = false, data }: { service?: boolean; data?: CommercialWorkspaceData }) {
  const [values, setValues] = useState({price:"",cost:"",discount:"0",freight:"0",other:"0",overhead:"0",feePct:"0",taxPct:"0",hours:"",hourlyCost:"",aiCost:"0"});
  const [details, setDetails] = useState({name:"",sku:"",deliverables:"",deadline:"",terms:""});
  const [result, setResult] = useState<ReturnType<typeof calculateProfit> | null>(null);
  const [prepared, setPrepared] = useState<ReturnType<typeof prepareService> | null>(null);
  const [error, setError] = useState("");
  const save = useServerFn(saveCommercialRecord); const client = useQueryClient();
  const mutation = useMutation({ mutationFn: save, onSuccess: async () => {
    await client.invalidateQueries({queryKey:["commercial"]});
    toast.success("Pacote salvo no catálogo comercial. Crie uma proposta para a oportunidade do cliente.");
  }});
  const canSave = !!data?.org && ["owner","admin","manager","seller"].includes(data.role ?? "");
  const prefix = service ? "service-profit" : "product-profit";
  function reset() { setResult(null); setPrepared(null); setError(""); mutation.reset(); }
  function submit(e: FormEvent) {
    e.preventDefault(); setError(""); setPrepared(null); setResult(null); mutation.reset();
    try {
      const input: ProfitInput = { price:parseMoney(values.price),cost:parseMoney(values.cost),discount:parseMoney(values.discount),
        freight:parseMoney(values.freight),other:parseMoney(values.other),overhead:parseMoney(values.overhead),
        feePct:decimal(values.feePct),taxPct:decimal(values.taxPct),
        hours:service?decimal(values.hours):0,hourlyCost:service?parseMoney(values.hourlyCost):0,aiCost:service?parseMoney(values.aiCost):0 };
      const calculated = calculateProfit(input);
      const packageResult = service ? prepareService(details, input) : null;
      setResult(calculated); setPrepared(packageResult);
    } catch (err) { setError(err instanceof Error && err.name !== "ZodError" ? err.message : "Confira os campos: valores não negativos, preço maior que desconto e taxas somadas abaixo de 100%."); }
  }
  return <section aria-label={service?"Preparação de serviços":"Simulação de lucro"} className="min-w-0 rounded-lg border border-border bg-card p-5 sm:p-8">
    <p className="eyebrow mb-2">{service?"Serviços com IA":"Produtos das suas lojas"}</p>
    <h2 className="text-2xl font-semibold">{service?"Prepare sua proposta de serviço":"Quanto sobra em cada venda?"}</h2>
    <p className="mt-2 text-sm text-muted-foreground">Simulação com seus valores, sem alterar a loja ou confirmar pagamentos. Os campos com zero significam custos não considerados; ajuste-os antes de decidir.</p>
    <form onSubmit={submit} className="mt-6 space-y-6">
      {service?<fieldset className="grid gap-4 sm:grid-cols-2"><legend className="mb-3 font-semibold">Seu pacote</legend>
        {([['name','Nome do serviço'],['sku','Identificador do pacote'],['deadline','Prazo de entrega'],['terms','Condições de pagamento']] as const).map(([key,label])=><div key={key} className="min-w-0 space-y-2"><Label htmlFor={`${prefix}-${key}`}>{label}</Label><Input id={`${prefix}-${key}`} required maxLength={key==="name"?120:key==="sku"?80:key==="deadline"?300:500} value={details[key]} onChange={e=>{setDetails({...details,[key]:e.target.value});reset();}}/></div>)}
        <div className="space-y-2 sm:col-span-2"><Label htmlFor={`${prefix}-deliverables`}>Entregas incluídas e limites do serviço</Label><Textarea id={`${prefix}-deliverables`} required maxLength={2000} value={details.deliverables} onChange={e=>{setDetails({...details,deliverables:e.target.value});reset();}}/></div>
      </fieldset>:null}
      <fieldset className="grid gap-4 sm:grid-cols-2"><legend className="mb-3 font-semibold">Preço e custos por {service?"pacote":"venda"}</legend>
        {[...moneyFields, ['feePct','Taxas de pagamento / plataforma (%)'], ['taxPct','Impostos estimados (%)'], ...(service?[['hours','Horas de trabalho'],['hourlyCost','Custo da sua hora (R$)'],['aiCost','Custo da IA por pacote (R$)']]:[])].map(([key,label])=>{
          const k=key as keyof typeof values;
          return <div key={k} className="min-w-0 space-y-2"><Label htmlFor={`${prefix}-${k}`}>{label}</Label><Input id={`${prefix}-${k}`} inputMode="decimal" required maxLength={20} value={values[k]} onChange={e=>{setValues({...values,[k]:e.target.value});reset();}}/></div>;
        })}
      </fieldset>
      <p className="text-xs leading-relaxed text-muted-foreground">Taxas e impostos são deduzidos do preço após desconto. Frete é apenas sua parte do custo. Divida custos fixos pelas vendas esperadas e informe essa parcela. {service?"O preço do pacote é final, com impostos incluídos; salvar não adiciona imposto novamente. O custo da IA é informado por você, não medido automaticamente.":"Não é apuração contábil nem lucro recebido."}</p>
      <Button type="submit" disabled={mutation.isPending}>{service?<FileText/>:<Calculator/>}{service?"Preparar proposta e calcular lucro":"Calcular lucro completo"}</Button>
    </form>
    {error?<p role="alert" className="mt-4 text-sm text-destructive">{error}</p>:null}
    {result?<div aria-live="polite" className="mt-6 space-y-4 border-t border-border pt-6">
      <div className="grid gap-3 sm:grid-cols-3">{[["Preço após desconto",commercialMoney(result.revenue)],["Custos + taxas + impostos",commercialMoney(result.costs+result.fees+result.taxes)],["Lucro estimado",commercialMoney(result.profit)]].map(([label,value])=><div key={label} className="min-w-0 rounded-md bg-muted p-4"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 break-words text-xl font-semibold">{value}</p></div>)}</div>
      <p className={result.belowCost?"text-destructive":"text-primary"}>{result.belowCost?"Atenção: esta venda dá prejuízo.":result.profit===0?"Esta venda apenas cobre os custos informados.":"Esta venda tem margem positiva nos custos informados."}</p>
      <p className="text-sm">Margem estimada: {result.margin.toLocaleString("pt-BR",{maximumFractionDigits:2})}% · Taxas: {commercialMoney(result.fees)} · Impostos: {commercialMoney(result.taxes)}</p>
      {service?<p className="text-sm">Trabalho: {commercialMoney(result.labor)} · IA: {commercialMoney(parseMoney(values.aiCost))}</p>:null}
      <p className="text-sm text-muted-foreground">Preço mínimo conservador para cobrir custos: {commercialMoney(result.minimumPrice)}. {result.minimumPrice>parseMoney(values.price)?"O preço original não cobre os custos.":`Desconto máximo conservador sobre o preço original: ${commercialMoney(result.maxDiscount)}.`} Não inclui margem de segurança nem custos não informados.</p>
      {prepared?<div className="space-y-3"><Label htmlFor={`${prefix}-text`}>Texto da proposta para revisão e cópia manual</Label><Textarea id={`${prefix}-text`} readOnly rows={10} value={prepared.text}/>
        <Button variant="outline" disabled={!canSave||mutation.isPending||mutation.isSuccess} onClick={()=>{if(data?.org)mutation.mutate({data:{org:data.org,record:prepared.record}});}}><Save/>{mutation.isPending?"Salvando…":mutation.isSuccess?"Pacote salvo":"Salvar pacote no catálogo"}</Button>
        <p className="text-xs text-muted-foreground">{canSave?"Salva entregas, prazo, preço final e condições no catálogo interno. Depois use Nova proposta e selecione a oportunidade do cliente e este pacote. Nenhuma mensagem é enviada.":"Você pode preparar o texto sem clientes. Para salvar, crie ou selecione uma organização com permissão de escrita. Uma proposta comercial salva exige um cliente e uma oportunidade reais."}</p>
        {mutation.error?<p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>:null}
      </div>:null}
    </div>:null}
    <p className="mt-5 text-xs text-muted-foreground">Os valores da simulação não são salvos e serão limpos ao recarregar. {service?"Somente o botão Salvar pacote guarda a oferta; custos internos não aparecem no texto para o cliente.":""}</p>
  </section>;
}
function decimal(value: string) {
  if (!/^\d+(?:[.,]\d{1,4})?$/.test(value.trim())) throw new Error("Informe números não negativos, sem separador de milhar.");
  return Number(value.trim().replace(",", "."));
}
