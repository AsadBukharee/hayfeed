import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@/lib/server-fn";
import { Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Image } from "@/components/ui/image";
import { PROVINCES } from "@/lib/format";
import { saveListing } from "@/lib/seller.functions";
import { uploadImage } from "@/api/client";

const num = (v) => (v === "" || v === null || v === undefined ? null : Number(v));

const fromListing = (listing) => ({
  title: listing?.title || "",
  category_id: listing?.category_id ? String(listing.category_id) : "",
  description: listing?.description || "",
  quality_details: listing?.quality_details || "",
  images: listing?.images || [],
  bale_weight_kg: listing?.bale_weight_kg ?? "",
  unit: listing?.unit || "bale",
  unit_price: listing?.unit_price ?? "",
  quantity_available: listing?.quantity_available ?? "",
  min_order_quantity: listing?.min_order_quantity ?? 1,
  city: listing?.city || "",
  district: listing?.district || "",
  province: listing?.province || "Punjab",
  packaging_type: listing?.packaging_type || "",
  packaging_details: listing?.packaging_details || "",
  moisture_level: listing?.moisture_level || "",
  delivery_available: !!listing?.delivery_available,
  transport_notes: listing?.transport_notes || "",
  wholesale_price: listing?.wholesale_price ?? "",
  wholesale_min_qty: listing?.wholesale_min_qty ?? "",
  export_available: !!listing?.export_available,
});

export default function ListingForm({ listing, categories = [] }) {
  const submit = useServerFn(saveListing);
  const navigate = useNavigate();
  const [form, setForm] = useState(fromListing(listing));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const field = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { file_url } = await uploadImage(file);
      setForm((f) => ({ ...f, images: [...f.images, file_url].slice(0, 6) }));
    } catch {
      toast.error("Could not upload that photo.");
    } finally {
      setUploading(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    const category = categories.find((c) => String(c.id) === form.category_id);
    if (!category) {
      toast.error("Choose a category for this listing.");
      return;
    }
    setBusy(true);
    try {
      await submit({
        data: {
          ...(listing ? { id: listing.id } : {}),
          title: form.title,
          category_id: category.id,
          description: form.description,
          quality_details: form.quality_details || "",
          images: form.images,
          bale_weight_kg: num(form.bale_weight_kg),
          unit: form.unit,
          unit_price: Number(form.unit_price),
          quantity_available: Number(form.quantity_available || 0),
          min_order_quantity: Number(form.min_order_quantity || 1),
          city: form.city,
          district: form.district || form.city,
          province: form.province,
          packaging_type: form.packaging_type || "",
          packaging_details: form.packaging_details || "",
          moisture_level: form.moisture_level || "",
          delivery_available: form.delivery_available,
          transport_notes: form.transport_notes || "",
          wholesale_price: num(form.wholesale_price),
          wholesale_min_qty: num(form.wholesale_min_qty),
          export_available: form.export_available,
        },
      });
      toast.success(listing ? "Listing updated" : "Listing submitted for approval");
      navigate({ to: "/seller" });
    } catch (error) {
      toast.error(error?.message || "Could not save this listing.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-6">
      <section className="rounded-2xl border border-border/70 bg-card p-6">
        <h2 className="font-heading text-2xl">Product</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="l-title">Listing title</Label>
            <Input
              id="l-title"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="e.g. Premium Alfalfa Bales — Second Cut"
              required
              minLength={5}
            />
          </div>
          <div>
            <Label htmlFor="l-cat">Category</Label>
            <select
              id="l-cat"
              value={form.category_id}
              onChange={(e) => set("category_id", e.target.value)}
              className={field}
              required
            >
              <option value="">Select a category</option>
              {categories.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="l-moisture">Moisture / quality spec (optional)</Label>
            <Input
              id="l-moisture"
              value={form.moisture_level}
              onChange={(e) => set("moisture_level", e.target.value)}
              placeholder="e.g. 12-14% moisture"
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="l-desc">Description</Label>
            <Textarea
              id="l-desc"
              rows={4}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="How it was cut and stored, what it is good for, loading details…"
              required
              minLength={20}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="l-quality">Quality details (optional)</Label>
            <Textarea
              id="l-quality"
              rows={3}
              value={form.quality_details}
              onChange={(e) => set("quality_details", e.target.value)}
              placeholder="Protein, colour, leaf-to-stem ratio, impurities…"
            />
          </div>
        </div>

        <div className="mt-4">
          <Label>Photos</Label>
          <div className="mt-2 flex flex-wrap gap-2">
            {form.images.map((src, i) => (
              <div key={`${src}-${i}`} className="relative h-20 w-24 overflow-hidden rounded-xl border border-border">
                <Image src={src} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, images: f.images.filter((_, idx) => idx !== i) }))}
                  className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white"
                  aria-label="Remove photo"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            {form.images.length < 6 && (
              <label className="flex h-20 w-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border text-[11px] text-muted-foreground hover:border-accent">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                Add photo
                <input type="file" accept="image/*" className="hidden" onChange={upload} />
              </label>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border/70 bg-card p-6">
        <h2 className="font-heading text-2xl">Price & stock</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <Label htmlFor="l-unit">Pricing unit</Label>
            <select id="l-unit" value={form.unit} onChange={(e) => set("unit", e.target.value)} className={field}>
              <option value="bale">Per bale</option>
              <option value="kg">Per kg</option>
              <option value="ton">Per ton</option>
            </select>
          </div>
          <div>
            <Label htmlFor="l-price">Unit price (PKR)</Label>
            <Input
              id="l-price"
              value={form.unit_price}
              onChange={(e) => set("unit_price", e.target.value)}
              inputMode="numeric"
              required
            />
          </div>
          <div>
            <Label htmlFor="l-bale">Bale weight (kg)</Label>
            <Input
              id="l-bale"
              value={form.bale_weight_kg}
              onChange={(e) => set("bale_weight_kg", e.target.value)}
              inputMode="numeric"
              placeholder="e.g. 25"
            />
          </div>
          <div>
            <Label htmlFor="l-qty">Quantity available</Label>
            <Input
              id="l-qty"
              value={form.quantity_available}
              onChange={(e) => set("quantity_available", e.target.value)}
              inputMode="numeric"
              required
            />
          </div>
          <div>
            <Label htmlFor="l-min">Minimum order</Label>
            <Input
              id="l-min"
              value={form.min_order_quantity}
              onChange={(e) => set("min_order_quantity", e.target.value)}
              inputMode="numeric"
              required
            />
          </div>
          <div>
            <Label htmlFor="l-pack">Packaging type</Label>
            <Input
              id="l-pack"
              value={form.packaging_type}
              onChange={(e) => set("packaging_type", e.target.value)}
              placeholder="e.g. Twine-tied bale"
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="l-packdet">Packaging details</Label>
            <Input
              id="l-packdet"
              value={form.packaging_details}
              onChange={(e) => set("packaging_details", e.target.value)}
              placeholder="e.g. 25kg bales, 12 per layer"
            />
          </div>
          <div>
            <Label htmlFor="l-wprice">Wholesale price (optional)</Label>
            <Input
              id="l-wprice"
              value={form.wholesale_price}
              onChange={(e) => set("wholesale_price", e.target.value)}
              inputMode="numeric"
            />
          </div>
          <div>
            <Label htmlFor="l-wmin">Wholesale from qty</Label>
            <Input
              id="l-wmin"
              value={form.wholesale_min_qty}
              onChange={(e) => set("wholesale_min_qty", e.target.value)}
              inputMode="numeric"
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border/70 bg-card p-6">
        <h2 className="font-heading text-2xl">Location & transport</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <Label htmlFor="l-city">City / town</Label>
            <Input id="l-city" value={form.city} onChange={(e) => set("city", e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="l-district">District</Label>
            <Input id="l-district" value={form.district} onChange={(e) => set("district", e.target.value)} />
          </div>
          <div>
            <Label htmlFor="l-province">Province</Label>
            <select
              id="l-province"
              value={form.province}
              onChange={(e) => set("province", e.target.value)}
              className={field}
            >
              {PROVINCES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <Label htmlFor="l-transport">Transport notes</Label>
            <Input
              id="l-transport"
              value={form.transport_notes}
              onChange={(e) => set("transport_notes", e.target.value)}
              placeholder="Delivery radius, freight rates, loading arrangements…"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-6">
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.delivery_available}
              onChange={(e) => set("delivery_available", e.target.checked)}
              className="h-4 w-4 accent-[#2D4739]"
            />
            I can arrange delivery
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.export_available}
              onChange={(e) => set("export_available", e.target.checked)}
              className="h-4 w-4 accent-[#2D4739]"
            />
            Available for export
          </label>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={busy || uploading} className="rounded-full px-7">
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {listing ? "Save changes" : "Submit listing"}
        </Button>
        <p className="text-xs text-muted-foreground">
          New listings are reviewed by our team before going live.
        </p>
      </div>
    </form>
  );
}