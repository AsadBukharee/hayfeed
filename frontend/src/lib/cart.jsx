import { createContext, useContext, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "hayfeed-cart-v2";

// The seller's wholesale price applies once a line reaches their wholesale quantity —
// the same rule the server uses when the order is placed.
export const linePrice = (item) =>
  item.wholesalePrice && item.wholesaleMinQty && item.qty >= item.wholesaleMinQty
    ? item.wholesalePrice
    : item.unitPrice;

export const lineTotal = (item) => item.qty * linePrice(item);

const clampQty = (item, qty) => {
  const min = item.minQty || 1;
  const max = Math.max(min, item.stock || min);
  return Math.min(max, Math.max(min, Math.round(Number(qty)) || min));
};
const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      /* ignore a corrupted cart */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage may be unavailable */
    }
  }, [items, ready]);

  const value = useMemo(() => {
    const addItem = (listing, qty = 1) => {
      setItems((prev) => {
        const existing = prev.find((i) => i.listingId === listing.id);
        if (existing) {
          return prev.map((i) =>
            i.listingId === listing.id ? { ...i, qty: clampQty(i, i.qty + qty) } : i
          );
        }
        return [
          ...prev,
          {
            listingId: listing.id,
            title: listing.title,
            image: listing.images?.[0] || "",
            unit: listing.unit,
            unitPrice: listing.unit_price,
            wholesalePrice: listing.wholesale_price || null,
            wholesaleMinQty: listing.wholesale_min_qty || null,
            baleWeightKg: listing.bale_weight_kg || null,
            minQty: listing.min_order_quantity || 1,
            stock: listing.quantity_available || 0,
            sellerProfileId: listing.seller_profile_id,
            sellerName: listing.seller_name,
            deliveryAvailable: !!listing.delivery_available,
            qty,
          },
        ];
      });
    };

    const removeItem = (listingId) =>
      setItems((prev) => prev.filter((i) => i.listingId !== listingId));

    const setQty = (listingId, qty) =>
      setItems((prev) =>
        prev.map((i) => (i.listingId === listingId ? { ...i, qty: clampQty(i, qty) } : i))
      );

    const clear = () => setItems([]);

    return {
      items,
      addItem,
      removeItem,
      setQty,
      clear,
      // Number of lots in the basket — quantities are bales, kilos or tons and do not add up.
      count: items.length,
      subtotal: items.reduce((n, i) => n + lineTotal(i), 0),
    };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}