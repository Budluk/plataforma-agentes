import { describe, expect, it } from "vitest";
import { cartSummary, parsePriceCents, setCartQuantity } from "@/lib/core/cart";

describe("storefront preview cart", () => {
  const products = [{ id: "one", name: "Produto de teste", priceCents: 1990, category: "Teste" }];
  it("keeps BRL amounts in integer cents", () => {
    expect(parsePriceCents("19,90")).toBe(1990);
    expect(parsePriceCents("0.29")).toBe(29);
    expect(parsePriceCents("19,999")).toBeNull();
    expect(parsePriceCents("-1")).toBeNull();
    expect(parsePriceCents("0")).toBeNull();
  });
  it("updates quantities and removes a line at zero", () => {
    const lines = setCartQuantity([], "one", 2);
    expect(cartSummary(products, lines)).toMatchObject({ quantity: 2, totalCents: 3980 });
    expect(setCartQuantity(lines, "one", 0)).toEqual([]);
    expect(setCartQuantity(lines, "one", -1)).toEqual(lines);
  });
  it("never prices a missing product or fractional quantity", () => {
    expect(cartSummary(products, [{ productId: "missing", quantity: 1 }]).items).toEqual([]);
    expect(cartSummary(products, [{ productId: "one", quantity: 1.5 }]).items).toEqual([]);
  });
});
