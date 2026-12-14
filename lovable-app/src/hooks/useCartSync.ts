import { useEffect } from "react";
import { useShopifyCart } from "@/stores/shopifyCart";
export function useCartSync() {
  const syncCart = useShopifyCart((state) => state.syncCart);
  useEffect(() => {
    void Promise.resolve(useShopifyCart.persist?.rehydrate()).then(() => syncCart());
    const visible = () => {
      if (document.visibilityState === "visible") void syncCart();
    };
    document.addEventListener("visibilitychange", visible);
    return () => document.removeEventListener("visibilitychange", visible);
  }, [syncCart]);
}
