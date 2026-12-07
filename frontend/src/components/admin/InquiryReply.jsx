import { useState } from "react";
import { useServerFn } from "@/lib/server-fn";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { replyToInquiry } from "@/lib/admin.functions";

export default function InquiryReply({ inquiry, onReplied }) {
  const submit = useServerFn(replyToInquiry);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (e) => {
    e.preventDefault();
    if (!inquiry?.email) {
      toast.error("This enquiry has no email address to reply to.");
      return;
    }
    setBusy(true);
    try {
      await submit({ data: { inquiryId: inquiry.id, message } });
      toast.success(`Reply sent to ${inquiry.email}`);
      setMessage("");
      setOpen(false);
      onReplied?.();
    } catch (error) {
      toast.error(error?.message || "Could not send the reply.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="rounded-full">
          Reply by email
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reply to {inquiry?.name || "buyer"}</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground">
          To {inquiry?.email || "—"}
          {inquiry?.phone ? ` · ${inquiry.phone}` : ""}
        </p>
        <form onSubmit={send} className="mt-3 space-y-3">
          <Textarea
            rows={6}
            required
            minLength={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type your reply to the buyer…"
          />
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="ghost" size="sm">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" size="sm" disabled={busy}>
              {busy ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              Send reply
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}