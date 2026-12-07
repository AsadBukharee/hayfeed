import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/lib/AuthContext";
import { sendInquiry } from "@/lib/order.functions";

const EMPTY = { name: "", email: "", phone: "", quantity: "", country: "", message: "" };

/**
 * Contact / export-desk form. Visitors can write without an account — they leave an email
 * so the team can reply; signed-in members are recognised and skip that field.
 */
export default function MessageForm({
  type,
  idPrefix,
  messageLabel,
  messagePlaceholder,
  submitLabel,
  successMessage,
  withVolume = false,
}) {
  const { isAuthenticated, user } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const id = (name) => `${idPrefix}-${name}`;

  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await sendInquiry({
        data: {
          type,
          message: form.message,
          name: form.name || user?.full_name || "",
          phone: form.phone,
          email: isAuthenticated ? undefined : form.email,
          quantity: form.quantity,
          destinationCountry: form.country,
        },
      });
      toast.success(successMessage);
      setForm(EMPTY);
    } catch (error) {
      toast.error(error?.message || "Could not send your message. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={send} className="mt-5 space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor={id("name")}>Name</Label>
          <Input
            id={id("name")}
            autoComplete="name"
            value={form.name}
            onChange={set("name")}
            placeholder={user?.full_name || "Your name"}
            required={!isAuthenticated}
          />
        </div>
        <div>
          <Label htmlFor={id("phone")}>Phone / WhatsApp</Label>
          <Input
            id={id("phone")}
            type="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={set("phone")}
            placeholder={user?.phone || "+92 3XX XXXXXXX"}
          />
        </div>
      </div>
      {!isAuthenticated && (
        <div>
          <Label htmlFor={id("email")}>Email</Label>
          <Input
            id={id("email")}
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={set("email")}
            placeholder="you@example.com"
            required
          />
        </div>
      )}
      {withVolume && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor={id("qty")}>Volume</Label>
            <Input id={id("qty")} value={form.quantity} onChange={set("quantity")} placeholder="e.g. 2 x 40ft containers" />
          </div>
          <div>
            <Label htmlFor={id("country")}>Destination</Label>
            <Input id={id("country")} value={form.country} onChange={set("country")} placeholder="e.g. Saudi Arabia" />
          </div>
        </div>
      )}
      <div>
        <Label htmlFor={id("msg")}>{messageLabel}</Label>
        <Textarea
          id={id("msg")}
          rows={withVolume ? 4 : 6}
          required
          minLength={5}
          value={form.message}
          onChange={set("message")}
          placeholder={messagePlaceholder}
        />
      </div>
      <Button type="submit" disabled={busy} className="w-full rounded-full">
        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        {submitLabel}
      </Button>
    </form>
  );
}
