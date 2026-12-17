import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Wallet, Copy, ShieldCheck, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { confirmUsdcReceipt, saveUsdcWallet } from "@/lib/api/commercial.functions";
import type { CommercialWorkspaceData } from "@/lib/commercialQueries";
import { USDC_NETWORKS, parseUsdc, formatUsdc, usdcNetworkLabel, usdcTransactionUrl, usdcWalletInput, usdcReceiptInput } from "@/lib/core/usdc";
import { Choice } from "@/components/commercial-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function UsdcReceiving({ data }: { data: CommercialWorkspaceData }) {
  const [network, setNetwork] = useState<string>(data.usdcWallet?.network ?? "");
  const [address, setAddress] = useState(data.usdcWallet?.address ?? "");
  const [walletConfirm, setWalletConfirm] = useState("");
  const [amount, setAmount] = useState("");
  const [transaction, setTransaction] = useState("");
  const [proposal, setProposal] = useState("none");
  const [receiptConfirm, setReceiptConfirm] = useState("");
  const [error, setError] = useState("");
  const client = useQueryClient();
  const save = useServerFn(saveUsdcWallet);
  const confirm = useServerFn(confirmUsdcReceipt);
  const walletMutation = useMutation({ mutationFn: save, onSuccess: async () => { setWalletConfirm(""); await client.invalidateQueries({ queryKey: ["commercial"] }); toast.success("Carteira pública salva e auditada."); } });
  const receiptMutation = useMutation({ mutationFn: confirm, onSuccess: async () => { setAmount(""); setTransaction(""); setReceiptConfirm(""); await client.invalidateQueries({ queryKey: ["commercial"] }); toast.success("Recebimento registrado por confirmação manual."); } });
  const canConfigure = !!data.org && ["owner", "admin"].includes(data.role ?? "");
  const canConfirm = !!data.org && ["owner", "admin", "manager"].includes(data.role ?? "");
  const busy = walletMutation.isPending || receiptMutation.isPending;
  const wallet = data.usdcWallet;
  return <section className="space-y-6" aria-label="Recebimentos em USDC">
    <div className="rounded-lg border border-border bg-card p-5"><h2 className="flex items-center gap-2 text-xl font-semibold"><Wallet className="text-primary"/>Receber em USDC</h2><p className="mt-3 text-sm text-muted-foreground">Carteira pública com confirmação manual. O painel não transfere dinheiro nem verifica a blockchain automaticamente. Reais e USDC permanecem separados; vincular uma proposta não a marca como paga.</p><p className="mt-3 text-sm text-warning">Escolha a rede suportada pela sua carteira e pelo pagador. Confira USDC nativo, rede, endereço e valor antes de enviar; não envie USDT ou outro token. Nunca informe chave privada ou frase de recuperação.</p>{!data.org?<p className="mt-3 text-sm">Crie uma organização real para salvar a carteira e registrar recebimentos.</p>:null}</div>
    <form className="rounded-lg border border-border p-5" onSubmit={e=>{e.preventDefault();setError("");if(!data.org)return;try{walletMutation.mutate({data:usdcWalletInput.parse({org:data.org,network,address,confirm:walletConfirm})});}catch{setError("Confira a rede, o endereço público e a confirmação SIM.");}}}>
      <h3 className="mb-4 text-lg font-semibold">Carteira de recebimento</h3><div className="grid gap-4 sm:grid-cols-2"><Choice id="usdc-network" label="Rede do USDC" value={network} options={USDC_NETWORKS.map(n=>({id:n.id,label:n.label}))} onChange={setNetwork}/><div className="space-y-2"><Label htmlFor="usdc-address">Endereço público da carteira</Label><Input id="usdc-address" value={address} onChange={e=>setAddress(e.target.value)} maxLength={42} autoComplete="off" required/></div><div className="space-y-2"><Label htmlFor="usdc-wallet-confirm">Digite SIM para salvar a carteira</Label><Input id="usdc-wallet-confirm" value={walletConfirm} onChange={e=>setWalletConfirm(e.target.value)} autoComplete="off"/></div><Button className="self-end" disabled={!canConfigure||busy||!network||!address||walletConfirm!=="SIM"}><ShieldCheck/>Salvar carteira pública</Button></div><p className="mt-3 text-xs text-muted-foreground">Somente proprietário e administrador podem alterar a carteira. Nenhuma rede vem selecionada por padrão.</p>
    </form>
    {wallet?<div className="rounded-lg border border-border bg-card p-5"><h3 className="font-semibold">Instruções para o pagador</h3><p className="mt-2">USDC · {usdcNetworkLabel(wallet.network)}</p><p className="mt-2 break-all font-mono text-sm">{wallet.address}</p><Button variant="outline" className="mt-4" onClick={async()=>{try{await navigator.clipboard.writeText(`Receber USDC na rede ${usdcNetworkLabel(wallet.network)}\nCarteira: ${wallet.address}\nConfira a rede e o token antes de enviar. Envie o hash após o pagamento; a confirmação será manual.`);toast.success("Instruções copiadas.");}catch{setError("Não foi possível copiar. Selecione o endereço exibido.");}}}><Copy/>Copiar instruções</Button></div>:null}
    <form className="rounded-lg border border-border p-5" onSubmit={e=>{e.preventDefault();setError("");if(!data.org)return;try{receiptMutation.mutate({data:usdcReceiptInput.parse({org:data.org,proposal:proposal==="none"?"":proposal,amountMicros:parseUsdc(amount),transactionHash:transaction,confirm:receiptConfirm})});}catch(e){setError(e instanceof Error&&e.name!=="ZodError"?e.message:"Confira o valor, o hash da transação e a confirmação SIM.");}}}>
      <h3 className="mb-2 text-lg font-semibold">Confirmar recebimento manualmente</h3><p className="mb-4 text-sm text-muted-foreground">Confira na carteira a transação concluída, o USDC recebido, o endereço e a rede antes de registrar. O hash informado não é verificado automaticamente.</p><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="usdc-amount">Valor recebido (USDC)</Label><Input id="usdc-amount" inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} required/></div><Choice id="usdc-proposal" label="Proposta vinculada (opcional)" value={proposal} onChange={setProposal} options={[{id:"none",label:"Sem proposta"},...data.proposals.map(p=>({id:p.id,label:`Proposta · versão ${p.version} · ${p.id.slice(0,8)}`}))]}/><div className="space-y-2 sm:col-span-2"><Label htmlFor="usdc-transaction">Hash da transação</Label><Input id="usdc-transaction" maxLength={66} value={transaction} onChange={e=>setTransaction(e.target.value)} required/></div><div className="space-y-2"><Label htmlFor="usdc-receipt-confirm">Digite SIM após conferir o recebimento</Label><Input id="usdc-receipt-confirm" value={receiptConfirm} onChange={e=>setReceiptConfirm(e.target.value)} autoComplete="off"/></div><Button className="self-end" disabled={!canConfirm||!wallet||busy||receiptConfirm!=="SIM"||!amount||!transaction}><ShieldCheck/>Registrar recebimento manual</Button></div>
    </form>
    {error||walletMutation.error||receiptMutation.error?<p role="alert" className="text-sm text-destructive">{error||walletMutation.error?.message||receiptMutation.error?.message}</p>:null}
    <div><h3 className="text-lg font-semibold">Histórico de recebimentos manuais</h3><p className="mt-2 text-xs text-muted-foreground">Até 200 registros recentes. Não são somados aos relatórios em reais.</p>{data.usdcReceipts.length===0?<p className="py-6 text-sm text-muted-foreground">Nenhum recebimento em USDC registrado.</p>:<div className="divide-y divide-border">{data.usdcReceipts.map(r=>{const url=usdcTransactionUrl(r.network,r.transaction_hash);return <div key={r.id} className="space-y-2 py-4"><p className="font-semibold">{formatUsdc(r.amount_micros)} · {usdcNetworkLabel(r.network)}</p><p className="text-xs text-muted-foreground">Confirmado manualmente · {new Date(r.confirmed_at).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"})}</p><p className="break-all font-mono text-xs">Destino: {r.wallet_address}</p>{url?<a className="inline-flex items-center gap-2 text-sm text-primary underline" href={url} target="_blank" rel="noopener noreferrer">Ver transação no explorador<ExternalLink className="size-4"/></a>:null}</div>;})}</div>}</div>
  </section>;
}
