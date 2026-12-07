import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@/lib/server-fn";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import EmptyState from "@/components/common/EmptyState";
import { useAuth } from "@/lib/AuthContext";
import { lineTotal, useCart } from "@/lib/cart";
import { money, PROVINCES, unitLabel } from "@/lib/format";
import { placeOrder } from "@/lib/order.functions";
import { getConfig } from "@/lib/public.functions";

export const Route = createFileRoute("/_authed/checkout")({
  head: () => ({ meta: [{ title: "Checkout — hayfeed.pk" }] }),
  component: CheckoutPage,
});

const PAYMENT_OPTIONS = {
  delivery: [
    { key: "cod", title: "Cash on delivery", body: "Pay when the bales arrive" },
    { key: "bank_transfer", title: "Bank transfer", body: "Seller shares details after confirming" },
  ],
  pickup: [
    { key: "on_pickup", title: "Pay at pickup", body: "Settle at the seller's yard" },
    { key: "bank_transfer", title: "Bank transfer", body: "Seller shares details after confirming" },
  ],
};

function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, clear } = useCart();
  const submit = useServerFn(placeOrder);

  const { data: config } = useQuery({ queryKey: ["config"], queryFn: getConfig, staleTime: Infinity });
  const deliveryFee = config?.delivery_fee ?? 2500;
  const [deliveryChoice, setDeliveryChoice] = useState("delivery");
  const [paymentChoice, setPaymentChoice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState(null);
  const [form, setForm] = useState({
    contactName: user?.full_name || "",
    contactPhone: user?.phone || "",
    address: "",
    city: "",
    district: "",
    province: "Punjab",
    notes: "",
  });

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const groups = Object.values(
    items.reduce((acc, item) => {
      const key = item.sellerProfileId || item.sellerName;
      if (!acc[key]) acc[key] = { sellerName: item.sellerName, items: [], deliveryAvailable: true };
      acc[key].items.push(item);
      if (!item.deliveryAvailable) acc[key].deliveryAvailable = false;
      return acc;
    }, {})
  );

  const anyPickupOnly = groups.some((g) => !g.deliveryAvailable);
  // A basket with a pickup-only lot cannot be delivered, so the choice is made for the buyer
  // instead of letting them fill the form and fail at the last step.
  const delivery = anyPickupOnly ? "pickup" : deliveryChoice;
  const paymentOptions = PAYMENT_OPTIONS[delivery];
  const payment = paymentOptions.some((o) => o.key === paymentChoice) ? paymentChoice : paymentOptions[0].key;
  const deliveryTotal = delivery === "delivery" ? groups.length * deliveryFee : 0;
  const total = subtotal + deliveryTotal;

  const place = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await submit({
        data: {
          items: items.map((i) => ({ listingId: i.listingId, qty: i.qty })),
          deliveryOption: delivery,
          paymentMethod: payment,
          contactName: form.contactName,
          contactPhone: form.contactPhone,
          ...(delivery === "delivery"
            ? { address: form.address, city: form.city, district: form.district || form.city, province: form.province }
            : {}),
          notes: form.notes || undefined,
        },
      });
      setPlaced(res.orders);
      clear();
    } catch (error) {
      toast.error(error?.message || "Could not place your order. Please review your basket.");
    } finally {
      setBusy(false);
    }
  };

  if (placed) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-16 text-center sm:px-6">
        <CheckCircle2 className="mx-auto h-14 w-14 text-primary" strokeWidth={1.4} />
        <h1 className="mt-5 font-heading text-4xl">Order placed</h1>
        <p className="mt-3 text-muted-foreground">
          Your order has been sent to the seller{placed.length > 1 ? "s" : ""}. You can track it any
          time from your orders page.
        </p>
        <div className="mt-7 space-y-2 text-left">
          {placed.map((o) => (
            <div
              key={o.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-card px-4 py-3"
            >
              <div>
                <p className="font-medium">{o.order_number}</p>
                <p className="text-xs text-muted-foreground">{o.seller_name}</p>
              </div>
              <p className="font-heading text-lg">{money(o.total)}</p>
            </div>
          ))}
        </div>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button asChild className="rounded-full px-6">
            <Link to="/orders">Track my orders</Link>
          </Button>
          <Button asChild variant="outline" className="rounded-full px-6">
            <Link to="/marketplace">Keep browsing</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          title="Nothing to check out"
          description="Add a few lots to your basket first."
          action={
            <Button asChild className="rounded-full px-6">
              <Link to="/marketplace">Browse listings</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-heading text-4xl">Checkout</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">
        {groups.length} seller{groups.length === 1 ? "" : "s"} · {items.length} item
        {items.length === 1 ? "" : "s"}
      </p>

      <form onSubmit={place} className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-border/70 bg-card p-6">
            <h2 className="font-heading text-2xl">Delivery or pickup</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                { key: "delivery", title: "Seller delivery", body: `${money(deliveryFee)} per seller`, disabled: anyPickupOnly },
                { key: "pickup", title: "I will collect", body: "Free — arrange with the seller" },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setDeliveryChoice(opt.key)}
                  disabled={opt.disabled}
                  aria-pressed={delivery === opt.key}
                  className={`rounded-xl border p-4 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    delivery === opt.key ? "border-primary bg-primary/5" : "border-border hover:border-accent/60"
                  }`}
                >
                  <p className="text-sm font-medium">{opt.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{opt.body}</p>
                </button>
              ))}
            </div>
            {anyPickupOnly && (
              <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-900">
                A lot in your basket is pickup only, so this order is set to collection. Remove that
                lot to have the rest delivered, or agree transport with the seller directly.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-border/70 bg-card p-6">
            <h2 className="font-heading text-2xl">{delivery === "delivery" ? "Contact & delivery" : "Your contact details"}</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="ck-name">Full name</Label>
                <Input id="ck-name" value={form.contactName} onChange={(e) => set("contactName", e.target.value)} required />
              </div>
              <div>
                <Label htmlFor="ck-phone">Mobile number</Label>
                <Input
                  id="ck-phone"
                  value={form.contactPhone}
                  onChange={(e) => set("contactPhone", e.target.value)}
                  placeholder="+92 3XX XXXXXXX"
                  required
                />
              </div>
            </div>

            {delivery === "delivery" && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="ck-address">Delivery address</Label>
                  <Input
                    id="ck-address"
                    value={form.address}
                    onChange={(e) => set("address", e.target.value)}
                    placeholder="Village / street, landmark"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="ck-city">City / town</Label>
                  <Input id="ck-city" value={form.city} onChange={(e) => set("city", e.target.value)} required />
                </div>
                <div>
                  <Label htmlFor="ck-district">District</Label>
                  <Input id="ck-district" value={form.district} onChange={(e) => set("district", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="ck-province">Province</Label>
                  <select
                    id="ck-province"
                    value={form.province}
                    onChange={(e) => set("province", e.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {PROVINCES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
            <div className="mt-4">
              <Label htmlFor="ck-notes">Notes for the seller (optional)</Label>
              <Input id="ck-notes" value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Truck access, timing…" />
            </div>
          </section>

          <section className="rounded-2xl border border-border/70 bg-card p-6">
            <h2 className="font-heading text-2xl">Payment</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {paymentOptions.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPaymentChoice(opt.key)}
                  aria-pressed={payment === opt.key}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    payment === opt.key ? "border-primary bg-primary/5" : "border-border hover:border-accent/60"
                  }`}
                >
                  <p className="text-sm font-medium">{opt.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{opt.body}</p>
                </button>
              ))}
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-border/70 bg-card p-6 lg:sticky lg:top-24">
          <h2 className="font-heading text-2xl">Order summary</h2>
          <div className="mt-4 space-y-4">
            {groups.map((g) => (
              <div key={g.sellerName}>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {g.sellerName}
                </p>
                <div className="mt-2 space-y-1.5">
                  {g.items.map((i) => (
                    <div key={i.listingId} className="flex justify-between gap-2 text-sm">
                      <span className="line-clamp-2 text-foreground/80">
                        {i.qty} {unitLabel(i.unit, i.qty)} · {i.title}
                      </span>
                      <span className="shrink-0 font-medium">{money(lineTotal(i))}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-2 border-t border-border/70 pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{money(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Delivery</span>
              <span>{deliveryTotal ? money(deliveryTotal) : delivery === "pickup" ? "Collection" : "Free"}</span>
            </div>
            <div className="flex justify-between border-t border-border/70 pt-2 font-heading text-xl">
              <span>Total</span>
              <span>{money(total)}</span>
            </div>
          </div>

          <Button type="submit" disabled={busy} className="mt-5 w-full rounded-full">
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Place order
          </Button>
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            Your order is sent to each seller separately. Stock is reserved when the order is placed.
          </p>
        </aside>
      </form>
    </div>
  );
}