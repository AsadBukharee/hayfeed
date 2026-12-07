import { useState } from "react";
import { useServerFn } from "@/lib/server-fn";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/AuthContext";
import { sendInquiry } from "@/lib/order.functions";

const COPY = {
  product: { title: "Send an enquiry", cta: "Send enquiry", placeholder: "Assalam o Alaikum, I would like to know more about availability and delivery to my farm…" },
  sample: { title: "Request a sample", cta: "Request sample", placeholder: "Please send a sample bale so we can check quality before ordering…" },
  export: { title: "Bulk / export enquiry", cta: "Send enquiry", placeholder: "We are interested in container volumes and FOB pricing for this lot…" },
  report: { title: "Report this listing", cta: "Send report", placeholder: "Tell us what looks wrong with this listing…" },
};

export default function InquiryDialog({ open, onOpenChange, listing, type = "product" }) {
  const { isAuthenticated, user, navigateToLogin } = useAuth();
  const submit = useServerFn(sendInquiry);
  const copy = COPY[type] || COPY.product;

  const [form, setForm] = useState({
    name: user?.full_name || "",
    phone: "",
    quantity: "",
    country: "",
    message: "",
  });
  const [busy, setBusy] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await submit({
        data: {
          type,
          listingId: listing?.id,
          message: form.message,
          quantity: form.quantity || undefined,
          destinationCountry: form.country || undefined,
          phone: form.phone || undefined,
          name: form.name || undefined,
        },
      });
      toast.success("Enquiry sent — the seller will get back to you.");
      onOpenChange(false);
      setForm({ name: user?.full_name || "", phone: "", quantity: "", country: "", message: "" });
    } catch (error) {
      toast.error(error?.message || "Could not send your enquiry. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">{copy.title}</DialogTitle>
          <DialogDescription>
            {listing ? listing.title : "Tell the exporter what you need."}
          </DialogDescription>
        </DialogHeader>

        {!isAuthenticated ? (
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Sign in to send an enquiry — this keeps sellers accountable and lets you track replies
              in your dashboard.
            </p>
            <Button className="w-full rounded-full" onClick={navigateToLogin}>
              Sign in to continue
            </Button>
          </div>
        ) : (
          <form onSubmit={send} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="inq-name">Your name</Label>
                <Input id="inq-name" value={form.name} onChange={(e) => set("name", e.target.value)} required />
              </div>
              <div>
                <Label htmlFor="inq-phone">Phone / WhatsApp</Label>
                <Input
                  id="inq-phone"
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  placeholder="+92 3XX XXXXXXX"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="inq-qty">Quantity needed</Label>
                <Input
                  id="inq-qty"
                  value={form.quantity}
                  onChange={(e) => set("quantity", e.target.value)}
                  placeholder={listing?.unit ? `e.g. 500 ${listing.unit}s` : "e.g. 1 container"}
                />
              </div>
              {type === "export" && (
                <div>
                  <Label htmlFor="inq-country">Destination country</Label>
                  <Input
                    id="inq-country"
                    value={form.country}
                    onChange={(e) => set("country", e.target.value)}
                    placeholder="e.g. United Arab Emirates"
                  />
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="inq-msg">Message</Label>
              <Textarea
                id="inq-msg"
                rows={4}
                value={form.message}
                onChange={(e) => set("message", e.target.value)}
                placeholder={copy.placeholder}
                required
                minLength={5}
              />
            </div>

            <Button type="submit" disabled={busy} className="w-full rounded-full">
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {copy.cta}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}