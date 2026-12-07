import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Minus, Plus, ShoppingBasket, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Image } from "@/components/ui/image";
import EmptyState from "@/components/common/EmptyState";
import { linePrice, lineTotal, useCart } from "@/lib/cart";
import { money, unitLabel } from "@/lib/format";

export const Route = createFileRoute("/_site/cart")({
  head: () => ({ meta: [{ title: "Your basket — hayfeed.pk" }] }),
  component: CartPage,
});

function CartPage() {
  const { items, setQty, removeItem, subtotal } = useCart();
  const navigate = useNavigate();

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <h1 className="font-heading text-4xl">Your basket</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Delivery is calculated per seller at checkout. You can always contact a seller directly
        instead.
      </p>

      {!items.length ? (
        <div className="mt-8">
          <EmptyState
            title="Your basket is empty"
            description="Browse the marketplace and add the lots you need — bales, tons or kilos."
            action={
              <Button asChild className="rounded-full px-6">
                <Link to="/marketplace">Browse listings</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_0.6fr]">
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.listingId}
                className="flex gap-4 rounded-2xl border border-border/70 bg-card p-4"
              >
                <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-secondary">
                  <Image src={item.image} alt={item.title} className="h-full w-full object-cover" />
                </div>
                <div className="flex-1">
                  <Link
                    to="/products/$productId"
                    params={{ productId: item.listingId }}
                    className="line-clamp-2 font-heading text-lg leading-snug hover:text-primary"
                  >
                    {item.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {item.sellerName} · {money(linePrice(item))} / {unitLabel(item.unit)}
                    {linePrice(item) < item.unitPrice && (
                      <span className="ml-1.5 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                        Wholesale price
                      </span>
                    )}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex items-center rounded-full border border-border">
                      <button
                        type="button"
                        onClick={() => setQty(item.listingId, item.qty - 1)}
                        disabled={item.qty <= item.minQty}
                        className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-secondary disabled:opacity-40"
                        aria-label="Decrease"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-12 text-center text-sm font-medium">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty(item.listingId, item.qty + 1)}
                        disabled={item.qty >= item.stock}
                        className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-secondary disabled:opacity-40"
                        aria-label="Increase"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.listingId)}
                      className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    Min {item.minQty} · {item.stock} in stock
                    {item.wholesalePrice && item.wholesaleMinQty && item.qty < item.wholesaleMinQty
                      ? ` · ${money(item.wholesalePrice)} each from ${item.wholesaleMinQty}`
                      : ""}
                  </p>
                </div>
                <div className="hidden text-right sm:block">
                  <p className="font-heading text-lg">{money(lineTotal(item))}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {item.qty} {unitLabel(item.unit, item.qty)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <aside className="h-fit rounded-2xl border border-border/70 bg-card p-6 lg:sticky lg:top-24">
            <h2 className="font-heading text-2xl">Summary</h2>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">{money(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Delivery</span>
                <span className="text-muted-foreground">Calculated at checkout</span>
              </div>
            </div>
            <Button
              className="mt-5 w-full rounded-full"
              onClick={() => navigate({ to: "/checkout" })}
            >
              <ShoppingBasket className="mr-2 h-4 w-4" strokeWidth={1.8} /> Proceed to checkout
            </Button>
            <Link
              to="/marketplace"
              className="mt-3 block text-center text-xs text-muted-foreground hover:text-foreground"
            >
              Continue shopping
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}