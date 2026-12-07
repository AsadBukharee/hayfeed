import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Loader2, Minus, Plus, ShoppingBasket, Truck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { money, unitLabel } from "@/lib/format";

export default function PurchasePanel({ listing }) {
  const { addItem } = useCart();
  const navigate = useNavigate();
  const min = Math.max(1, listing.min_order_quantity || 1);
  const stock = Math.max(0, listing.quantity_available || 0);
  const [qty, setQty] = useState(min);
  const [busy, setBusy] = useState(false);

  const clamp = (n) => Math.min(stock || min, Math.max(min, Number(n) || min));
  const wholesale =
    listing.wholesale_price && listing.wholesale_min_qty && qty >= listing.wholesale_min_qty;
  const price = wholesale ? listing.wholesale_price : listing.unit_price;
  const lineTotal = qty * price;
  const soldOut = stock < min || listing.status !== "active";
  const weightKg = listing.bale_weight_kg ? qty * listing.bale_weight_kg : null;

  const add = () => {
    if (stock < min) {
      toast.error("This lot is out of stock right now.");
      return;
    }
    addItem(listing, qty);
    toast.success(`${qty} ${unitLabel(listing.unit, qty)} added to your basket`);
  };

  const buyNow = () => {
    if (stock < min) {
      toast.error("This lot is out of stock right now.");
      return;
    }
    setBusy(true);
    addItem(listing, qty);
    navigate({ to: "/checkout" });
  };

  return (
    <div className="rounded-2xl border border-border/70 bg-card p-6">
      <div className="flex items-baseline gap-2">
        <span className="font-heading text-4xl text-foreground">{money(listing.unit_price)}</span>
        <span className="text-sm text-muted-foreground">/ {unitLabel(listing.unit)}</span>
      </div>
      {listing.unit === "bale" && listing.bale_weight_kg ? (
        <p className="mt-1 text-xs text-muted-foreground">
          ≈ {money(Math.round((listing.unit_price / listing.bale_weight_kg) * 1000))} per ton ·{" "}
          {listing.bale_weight_kg} kg bale
        </p>
      ) : null}

      <div className="mt-5 space-y-1.5 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">In stock</span>
          <span className="font-medium">
            {stock.toLocaleString("en-PK")} {unitLabel(listing.unit, stock)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Minimum order</span>
          <span className="font-medium">
            {min} {unitLabel(listing.unit, min)}
          </span>
        </div>
        {listing.wholesale_price ? (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Wholesale</span>
            <span className="font-medium text-primary">
              {money(listing.wholesale_price)} / {unitLabel(listing.unit)}
              <span className="text-muted-foreground"> from {listing.wholesale_min_qty}</span>
            </span>
          </div>
        ) : null}
      </div>

      <div className="mt-5 flex items-center gap-3">
        <div className="flex items-center rounded-full border border-border">
          <button
            type="button"
            onClick={() => setQty((q) => clamp(q - (q > min + 10 ? 10 : 1)))}
            className="flex h-10 w-10 items-center justify-center rounded-full text-foreground/70 hover:bg-secondary"
            aria-label="Decrease quantity"
          >
            <Minus className="h-4 w-4" />
          </button>
          <input
            value={qty}
            onChange={(e) => setQty(clamp(e.target.value))}
            inputMode="numeric"
            className="h-10 w-16 bg-transparent text-center text-sm font-medium outline-none"
            aria-label="Quantity"
          />
          <button
            type="button"
            onClick={() => setQty((q) => clamp(q + 1))}
            className="flex h-10 w-10 items-center justify-center rounded-full text-foreground/70 hover:bg-secondary"
            aria-label="Increase quantity"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <div className="text-right text-sm">
          <p className="text-muted-foreground">{wholesale ? "Wholesale total" : "Line total"}</p>
          <p className="font-heading text-xl">{money(lineTotal)}</p>
        </div>
      </div>

      {weightKg ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Total weight ≈ {(weightKg / 1000).toFixed(2)} tons
        </p>
      ) : null}

      <div className="mt-5 space-y-2">
        <Button onClick={buyNow} disabled={busy || soldOut} className="w-full rounded-full">
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {soldOut ? "Out of stock" : "Buy now"}
        </Button>
        <Button onClick={add} disabled={soldOut} variant="outline" className="w-full rounded-full">
          <ShoppingBasket className="mr-2 h-4 w-4" strokeWidth={1.7} /> Add to basket
        </Button>
      </div>

      <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
        <Truck className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.6} />
        {listing.delivery_available
          ? "Seller arranges delivery. Charges shown at checkout."
          : "Pickup only — transport is arranged with the seller."}
      </p>
    </div>
  );
}