import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { catalogSchema, formatCheckoutUrl, SHOPIFY_DOMAIN } from "@/lib/shopify";
import { useShopifyCart } from "@/stores/shopifyCart";

const variant = "gid://shopify/ProductVariant/123";
const lineId = "gid://shopify/CartLine/456";
const cartId = "gid://shopify/Cart/789";
// Disposable API fixtures only; never become store products or app demo data.
function cart(quantity: number) {
  return { id: cartId, checkoutUrl: `https://${SHOPIFY_DOMAIN}/checkouts/test`, totalQuantity: quantity, cost: { subtotalAmount: { amount: String(quantity * 19.9), currencyCode: "BRL" }, totalAmount: { amount: String(quantity * 19.9), currencyCode: "BRL" } }, lines: { nodes: quantity ? [{ id: lineId, quantity, cost: { totalAmount: { amount: String(quantity * 19.9), currencyCode: "BRL" } }, merchandise: { id: variant, title: "Padrão", availableForSale: true, price: { amount: "19.90", currencyCode: "BRL" }, selectedOptions: [], product: { title: "Fixture", handle: "fixture", featuredImage: null } } }] : [] } };
}
describe("human-operated Shopify cart", () => {
  it("accepts a real empty shop with no description", () => {
    const result = catalogSchema.parse({ shop: { name: "Minha loja", description: null }, products: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } } });
    expect(result.shop.description).toBe("");
    expect(result.products.nodes).toEqual([]);
  });
  const fetchMock = vi.fn();
  beforeEach(async () => {
    localStorage.clear();
    await useShopifyCart.persist.rehydrate();
    useShopifyCart.setState({ cart: null, error: null, isLoading: false });
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());
  const respond = (action: string, quantity: number) => fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ data: { [action]: { cart: cart(quantity), userErrors: [] } } }), { status: 200 }));
  it("creates through cartCreate, uses Shopify line IDs for updates and removes at zero", async () => {
    respond("cartCreate", 1);
    await useShopifyCart.getState().addItem(variant);
    expect(useShopifyCart.getState().cart?.totalQuantity).toBe(1);
    expect(useShopifyCart.getState().cart?.checkoutUrl).toContain("channel=online_store");
    const createCall = fetchMock.mock.calls[0];
    expect(JSON.parse(String(createCall?.[1]?.body)).variables).toEqual({ input: { lines: [{ merchandiseId: variant, quantity: 1 }] } });
    respond("cartLinesUpdate", 2);
    await useShopifyCart.getState().addItem(variant);
    expect(useShopifyCart.getState().cart?.cost.subtotalAmount.amount).toBe("39.8");
    const updateCall = fetchMock.mock.calls[1];
    expect(JSON.parse(String(updateCall?.[1]?.body)).variables).toEqual({ cartId, lines: [{ id: lineId, quantity: 2 }] });
    respond("cartLinesRemove", 0);
    await useShopifyCart.getState().updateQuantity(lineId, 0);
    expect(useShopifyCart.getState().cart).toBeNull();
  });
  it("adds subsequent variants via cartLinesAdd", async () => {
    useShopifyCart.setState({ cart: cart(1) });
    respond("cartLinesAdd", 2);
    await useShopifyCart.getState().addItem("gid://shopify/ProductVariant/999");
    const call = fetchMock.mock.calls[0];
    expect(JSON.parse(String(call?.[1]?.body)).query).toContain("cartLinesAdd");
  });
  it("preserves cart on network failure and clears an expired cart", async () => {
    useShopifyCart.setState({ cart: cart(1) });
    fetchMock.mockRejectedValueOnce(new Error("Network unavailable"));
    await useShopifyCart.getState().syncCart();
    expect(useShopifyCart.getState().cart?.totalQuantity).toBe(1);
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ data: { cartLinesUpdate: { cart: null, userErrors: [{ message: "Cart not found" }] } } }), { status: 200 }));
    await useShopifyCart.getState().updateQuantity(lineId, 2);
    expect(useShopifyCart.getState().cart).toBeNull();
    expect(useShopifyCart.getState().isLoading).toBe(false);
  });
  it("preserves the saved cart when Shopify blocks access for billing", async () => {
    useShopifyCart.setState({ cart: cart(1) });
    fetchMock.mockResolvedValueOnce(new Response("Payment required", { status: 402 }));
    await useShopifyCart.getState().syncCart();
    expect(useShopifyCart.getState().cart?.totalQuantity).toBe(1);
    expect(useShopifyCart.getState().error).toContain("cobrança");
    expect(useShopifyCart.getState().isLoading).toBe(false);
  });
  it("rejects manual or unsafe checkout origins and keeps API checkout channel", () => {
    expect(formatCheckoutUrl(`https://${SHOPIFY_DOMAIN}/checkouts/test`)).toBe(`https://${SHOPIFY_DOMAIN}/checkouts/test?channel=online_store`);
    expect(() => formatCheckoutUrl("https://attacker.example/checkout")).toThrow();
    expect(() => formatCheckoutUrl(`http://${SHOPIFY_DOMAIN}/checkout`)).toThrow();
  });
  it("restores the saved cart and then reconciles completed/empty carts", async () => {
    useShopifyCart.setState({ cart: cart(1) });
    const key = `shopify-cart-${SHOPIFY_DOMAIN}`;
    const saved = localStorage.getItem(key);
    if (!saved) throw new Error("Fixture cart was not persisted");
    useShopifyCart.getState().clearCart();
    localStorage.setItem(key, saved);
    await useShopifyCart.persist.rehydrate();
    expect(useShopifyCart.getState().cart?.totalQuantity).toBe(1);
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ data: { cart: null } }), { status: 200 }));
    await useShopifyCart.getState().syncCart();
    expect(useShopifyCart.getState().cart).toBeNull();
  });
});