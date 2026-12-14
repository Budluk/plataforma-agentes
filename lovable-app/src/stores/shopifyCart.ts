import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  CartExpiredError,
  cartSchema,
  createShopifyCart,
  addLineToShopifyCart,
  updateShopifyCartLine,
  removeLineFromShopifyCart,
  readShopifyCart,
  type ShopifyCart,
  SHOPIFY_DOMAIN,
} from "@/lib/shopify";

type State = {
  cart: ShopifyCart | null;
  isLoading: boolean;
  error: string | null;
  addItem: (variantId: string) => Promise<void>;
  updateQuantity: (lineId: string, quantity: number) => Promise<void>;
  removeItem: (lineId: string) => Promise<void>;
  syncCart: () => Promise<void>;
  clearCart: () => void;
};
export const useShopifyCart = create<State>()(
  persist(
    (set, get) => {
      const run = async (operation: () => Promise<ShopifyCart | null>) => {
        if (!useShopifyCart.persist?.hasHydrated()) await useShopifyCart.persist?.rehydrate();
        if (get().isLoading) return;
        set({ isLoading: true, error: null });
        try {
          const cart = await operation();
          set({ cart: cart?.totalQuantity ? cart : null });
        } catch (error) {
          set({
            error:
              error instanceof Error ? error.message : "Não foi possível atualizar o carrinho.",
            ...(error instanceof CartExpiredError ? { cart: null } : {}),
          });
        } finally {
          set({ isLoading: false });
        }
      };
      return {
        cart: null,
        isLoading: false,
        error: null,
        addItem: (variantId) =>
          run(async () => {
            if (!/^gid:\/\/shopify\/ProductVariant\/\d+$/.test(variantId))
              throw new Error("Selecione uma variante válida.");
            const cart = get().cart;
            if (!cart) return createShopifyCart(variantId, 1);
            const line = cart.lines.nodes.find((item) => item.merchandise.id === variantId);
            return line
              ? updateShopifyCartLine(cart.id, line.id, line.quantity + 1)
              : addLineToShopifyCart(cart.id, variantId, 1);
          }),
        updateQuantity: (lineId, quantity) =>
          run(async () => {
            const cart = get().cart;
            if (!cart) return null;
            if (!Number.isSafeInteger(quantity) || quantity < 0)
              throw new Error("Quantidade inválida.");
            return quantity === 0
              ? removeLineFromShopifyCart(cart.id, lineId)
              : updateShopifyCartLine(cart.id, lineId, quantity);
          }),
        removeItem: (lineId) =>
          run(async () => {
            const cart = get().cart;
            return cart ? removeLineFromShopifyCart(cart.id, lineId) : null;
          }),
        syncCart: () =>
          run(async () => {
            const cart = get().cart;
            return cart ? readShopifyCart(cart.id) : null;
          }),
        clearCart: () => set({ cart: null, error: null }),
      };
    },
    {
      name: `shopify-cart-${SHOPIFY_DOMAIN}`,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({ cart: state.cart }),
      merge: (persisted, current) => {
        const value =
          persisted && typeof persisted === "object" && "cart" in persisted
            ? cartSchema.safeParse(persisted.cart)
            : null;
        return { ...current, cart: value?.success ? value.data : null };
      },
    },
  ),
);
