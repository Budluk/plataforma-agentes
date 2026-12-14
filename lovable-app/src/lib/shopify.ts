import { z } from "zod";

export const SHOPIFY_DOMAIN = "w1nykv-z6.myshopify.com";
export const SHOPIFY_ADMIN_URL = `https://admin.shopify.com/store/${SHOPIFY_DOMAIN.replace(".myshopify.com", "")}`;
export const SHOPIFY_API_VERSION = "2026-10";
// Public Storefront token supplied by the native integration, never an Admin token.
const STOREFRONT_TOKEN = "c040e764024aa3dc257aba593c4db8d4";
const moneySchema = z.object({ amount: z.string(), currencyCode: z.string() });
const imageSchema = z.object({ url: z.string().url(), altText: z.string().nullable() });
const variantSchema = z.object({
  id: z.string(),
  title: z.string(),
  availableForSale: z.boolean(),
  price: moneySchema,
  selectedOptions: z.array(z.object({ name: z.string(), value: z.string() })),
});
export const productSchema = z.object({
  id: z.string(),
  title: z.string(),
  handle: z.string(),
  description: z.string(),
  productType: z.string(),
  images: z.object({ nodes: z.array(imageSchema) }),
  variants: z.object({ nodes: z.array(variantSchema) }),
  priceRange: z.object({ minVariantPrice: moneySchema }),
});
export type ShopifyProduct = z.infer<typeof productSchema>;
export const cartSchema = z.object({
  id: z.string(),
  checkoutUrl: z.string().url(),
  totalQuantity: z.number().int(),
  cost: z.object({ subtotalAmount: moneySchema, totalAmount: moneySchema }),
  lines: z.object({
    nodes: z.array(
      z.object({
        id: z.string(),
        quantity: z.number().int(),
        cost: z.object({ totalAmount: moneySchema }),
        merchandise: variantSchema.extend({
          product: z.object({
            title: z.string(),
            handle: z.string(),
            featuredImage: imageSchema.nullable(),
          }),
        }),
      }),
    ),
  }),
});
export type ShopifyCart = z.infer<typeof cartSchema>;
export const PRODUCT_FIELDS = `id title handle description productType priceRange { minVariantPrice { amount currencyCode } } images(first: 5) { nodes { url altText } } variants(first: 100) { nodes { id title availableForSale price { amount currencyCode } selectedOptions { name value } } }`;
const CART_FIELDS = `id checkoutUrl totalQuantity cost { subtotalAmount { amount currencyCode } totalAmount { amount currencyCode } } lines(first: 100) { nodes { id quantity cost { totalAmount { amount currencyCode } } merchandise { ... on ProductVariant { id title availableForSale price { amount currencyCode } selectedOptions { name value } product { title handle featuredImage { url altText } } } } } }`;

export async function storefrontApiRequest(
  query: string,
  variables: Record<string, unknown> = {},
): Promise<unknown> {
  const response = await fetch(
    `https://${SHOPIFY_DOMAIN}/api/${SHOPIFY_API_VERSION}/graphql.json`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": STOREFRONT_TOKEN,
      },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(20000),
    },
  );
  if (response.status === 402)
    throw new Error("A Shopify exige regularizar a cobrança da loja para liberar esta consulta.");
  if (!response.ok) throw new Error(`A Shopify não respondeu à consulta (${response.status}).`);
  const result = z
    .object({
      data: z.unknown().optional(),
      errors: z.array(z.object({ message: z.string() })).optional(),
    })
    .parse(await response.json());
  if (result.errors?.length)
    throw new Error(result.errors.map((error) => error.message).join("; "));
  return result.data;
}

export const catalogSchema = z.object({
  shop: z.object({ name: z.string(), description: z.string().nullable().transform((value) => value ?? "") }),
  products: z.object({
    nodes: z.array(productSchema),
    pageInfo: z.object({ hasNextPage: z.boolean(), endCursor: z.string().nullable() }),
  }),
});
export async function fetchShopifyCatalog(after: string | null = null) {
  return catalogSchema.parse(
    await storefrontApiRequest(
      `query Catalog($after: String) { shop { name description } products(first: 50, after: $after) { nodes { ${PRODUCT_FIELDS} } pageInfo { hasNextPage endCursor } } }`,
      { after },
    ),
  );
}
export async function fetchShopifyProduct(handle: string) {
  const data = z
    .object({ product: productSchema.nullable() })
    .parse(
      await storefrontApiRequest(
        `query Product($handle: String!) { product(handle: $handle) { ${PRODUCT_FIELDS} } }`,
        { handle },
      ),
    );
  return data.product;
}

export function formatCheckoutUrl(value: string): string {
  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    !(
      url.hostname === SHOPIFY_DOMAIN ||
      url.hostname === "checkout.shopify.com" ||
      url.hostname === "shop.app"
    )
  )
    throw new Error("Endereço de checkout não autorizado.");
  url.searchParams.set("channel", "online_store");
  return url.toString();
}
export function formatShopifyMoney(value: { amount: string; currencyCode: string }) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: value.currencyCode }).format(
    Number(value.amount),
  );
}
export class CartExpiredError extends Error {}
async function mutateCart(
  action: string,
  query: string,
  variables: Record<string, unknown>,
): Promise<ShopifyCart> {
  const body = z
    .record(
      z.object({
        cart: cartSchema.nullable(),
        userErrors: z.array(z.object({ message: z.string() })),
      }),
    )
    .parse(await storefrontApiRequest(query, variables));
  const result = body[action];
  if (!result) throw new Error("Resposta do carrinho indisponível.");
  if (result.userErrors.some((error) => /cart not found|does not exist/i.test(error.message)))
    throw new CartExpiredError("O carrinho expirou. Adicione os produtos novamente.");
  if (result.userErrors.length)
    throw new Error(result.userErrors.map((error) => error.message).join("; "));
  if (!result.cart) throw new CartExpiredError("O carrinho não está mais disponível.");
  return { ...result.cart, checkoutUrl: formatCheckoutUrl(result.cart.checkoutUrl) };
}
export async function createShopifyCart(variantId: string, quantity: number) {
  return mutateCart(
    "cartCreate",
    `mutation Create($input: CartInput!) { cartCreate(input: $input) { cart { ${CART_FIELDS} } userErrors { message } } }`,
    { input: { lines: [{ merchandiseId: variantId, quantity }] } },
  );
}
export async function addLineToShopifyCart(cartId: string, variantId: string, quantity: number) {
  return mutateCart(
    "cartLinesAdd",
    `mutation Add($cartId: ID!, $lines: [CartLineInput!]!) { cartLinesAdd(cartId: $cartId, lines: $lines) { cart { ${CART_FIELDS} } userErrors { message } } }`,
    { cartId, lines: [{ merchandiseId: variantId, quantity }] },
  );
}
export async function updateShopifyCartLine(cartId: string, lineId: string, quantity: number) {
  return mutateCart(
    "cartLinesUpdate",
    `mutation Update($cartId: ID!, $lines: [CartLineUpdateInput!]!) { cartLinesUpdate(cartId: $cartId, lines: $lines) { cart { ${CART_FIELDS} } userErrors { message } } }`,
    { cartId, lines: [{ id: lineId, quantity }] },
  );
}
export async function removeLineFromShopifyCart(cartId: string, lineId: string) {
  return mutateCart(
    "cartLinesRemove",
    `mutation Remove($cartId: ID!, $lineIds: [ID!]!) { cartLinesRemove(cartId: $cartId, lineIds: $lineIds) { cart { ${CART_FIELDS} } userErrors { message } } }`,
    { cartId, lineIds: [lineId] },
  );
}
export async function readShopifyCart(id: string) {
  return z
    .object({ cart: cartSchema.nullable() })
    .parse(
      await storefrontApiRequest(`query Cart($id: ID!) { cart(id: $id) { ${CART_FIELDS} } }`, {
        id,
      }),
    ).cart;
}
