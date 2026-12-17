import { describe, expect, it } from "vitest";
import { formatUsdc, parseUsdc, usdcReceiptInput, usdcTransactionUrl, usdcWalletInput } from "@/lib/core/usdc";

const org = "00000000-0000-4000-8000-000000000001";
const address = `0x${"a".repeat(40)}`;
const transactionHash = `0x${"A".repeat(64)}`;

describe("manual USDC receiving", () => {
  it("stores USDC with six decimal places as integer micros", () => {
    expect(parseUsdc("12,345678")).toBe(12_345_678);
    expect(parseUsdc("0.000001")).toBe(1);
    expect(formatUsdc(12_345_678)).toBe("12,345678 USDC");
  });

  it("rejects zero, negative values and more than six decimals", () => {
    expect(() => parseUsdc("0")).toThrow();
    expect(() => parseUsdc("-1")).toThrow();
    expect(() => parseUsdc("1,1234567")).toThrow();
  });

  it("requires a supported network, public address and SIM confirmation", () => {
    expect(usdcWalletInput.safeParse({ org, network: "base", address, confirm: "SIM" }).success).toBe(true);
    expect(usdcWalletInput.safeParse({ org, network: "ethereum", address, confirm: "SIM" }).success).toBe(false);
    expect(usdcWalletInput.safeParse({ org, network: "base", address: "private-key", confirm: "SIM" }).success).toBe(false);
    expect(usdcWalletInput.safeParse({ org, network: "base", address, confirm: "sim" }).success).toBe(false);
  });

  it("normalizes transaction hashes and builds only known explorer links", () => {
    const parsed = usdcReceiptInput.parse({ org, amountMicros: 1, transactionHash, confirm: "SIM" });
    expect(parsed.transactionHash).toBe(`0x${"a".repeat(64)}`);
    expect(usdcTransactionUrl("base", parsed.transactionHash)).toBe(`https://basescan.org/tx/0x${"a".repeat(64)}`);
    expect(usdcTransactionUrl("unknown", parsed.transactionHash)).toBeNull();
  });
});
