import { z } from "zod";

export const USDC_NETWORKS = [
  { id: "base", label: "Base", explorer: "https://basescan.org/tx/" },
  { id: "polygon", label: "Polygon", explorer: "https://polygonscan.com/tx/" },
  { id: "arbitrum", label: "Arbitrum", explorer: "https://arbiscan.io/tx/" },
] as const;

export const USDC_NETWORK_IDS = ["base", "polygon", "arbitrum"] as const;
export const MAX_USDC_MICROS = 10_000_000_000_000;
export const usdcNetworkSchema = z.enum(USDC_NETWORK_IDS);
export const usdcAddressSchema = z.string().trim().regex(/^0x[0-9a-fA-F]{40}$/, "Endereço público inválido.");
export const usdcTransactionSchema = z.string().trim().regex(/^0x[0-9a-fA-F]{64}$/, "Hash da transação inválido.").transform((value) => value.toLowerCase());
export const usdcAmountSchema = z.number().int().positive().max(MAX_USDC_MICROS);

export const usdcWalletInput = z.object({
  org: z.string().uuid(),
  network: usdcNetworkSchema,
  address: usdcAddressSchema,
  confirm: z.literal("SIM"),
}).strict();

export const usdcReceiptInput = z.object({
  org: z.string().uuid(),
  proposal: z.union([z.string().uuid(), z.literal("")]).optional(),
  amountMicros: usdcAmountSchema,
  transactionHash: usdcTransactionSchema,
  confirm: z.literal("SIM"),
}).strict();

export function parseUsdc(value: string): number {
  const normalized = value.trim().replace(",", ".");
  if (!/^(?:0|[1-9]\d{0,6})(?:\.\d{1,6})?$/.test(normalized)) {
    throw new Error("Informe um valor maior que zero, com até seis casas decimais.");
  }
  const [whole, fraction = ""] = normalized.split(".");
  if (whole === undefined) throw new Error("Valor em USDC inválido.");
  const micros = BigInt(whole) * 1_000_000n + BigInt((fraction + "000000").slice(0, 6));
  const amount = Number(micros);
  if (amount <= 0) throw new Error("Informe um valor maior que zero.");
  return usdcAmountSchema.parse(amount);
}

export function formatUsdc(micros: number): string {
  const amount = usdcAmountSchema.parse(micros) / 1_000_000;
  return `${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 6 }).format(amount)} USDC`;
}

export function usdcNetworkLabel(network: string): string {
  return USDC_NETWORKS.find((item) => item.id === network)?.label ?? network;
}

export function usdcTransactionUrl(network: string, transactionHash: string): string | null {
  const config = USDC_NETWORKS.find((item) => item.id === network);
  if (!config || !/^0x[0-9a-f]{64}$/.test(transactionHash)) return null;
  return `${config.explorer}${transactionHash}`;
}
