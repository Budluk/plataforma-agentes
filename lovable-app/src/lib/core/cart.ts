/** Preview commerce calculations. Never authorizes an order or a payment. */
export type PreviewProduct = { id: string; name: string; priceCents: number; category: string };
export type CartLine = { productId: string; quantity: number };

export function parsePriceCents(value: string): number | null {
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(value.trim());
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

export function setCartQuantity(
  lines: CartLine[],
  productId: string,
  quantity: number,
): CartLine[] {
  if (!Number.isSafeInteger(quantity) || quantity < 0) return lines;
  const others = lines.filter((line) => line.productId !== productId);
  return quantity === 0 ? others : [...others, { productId, quantity }];
}

export function cartSummary(products: PreviewProduct[], lines: CartLine[]) {
  const items = lines.flatMap((line) => {
    const product = products.find((item) => item.id === line.productId);
    if (
      !product ||
      !Number.isSafeInteger(product.priceCents) ||
      product.priceCents <= 0 ||
      !Number.isSafeInteger(line.quantity) ||
      line.quantity <= 0
    )
      return [];
    const totalCents = product.priceCents * line.quantity;
    if (!Number.isSafeInteger(totalCents)) return [];
    return [{ product, quantity: line.quantity, totalCents }];
  });
  const totalCents = items.reduce((sum, item) => sum + item.totalCents, 0);
  return {
    items,
    totalCents: Number.isSafeInteger(totalCents) ? totalCents : null,
    quantity: items.reduce((sum, item) => sum + item.quantity, 0),
  };
}
