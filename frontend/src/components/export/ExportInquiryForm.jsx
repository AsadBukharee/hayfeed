import MessageForm from "@/components/common/MessageForm";

export default function ExportInquiryForm() {
  return (
    <div className="rounded-2xl border border-border/70 bg-card p-6 sm:p-7">
      <h3 className="font-heading text-2xl">Talk to the export desk</h3>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Container volumes, specifications and sample requests — tell us what you need.
      </p>
      <MessageForm
        type="export"
        idPrefix="ex"
        withVolume
        messageLabel="Requirement"
        messagePlaceholder="Product, bale size, moisture spec, packing and expected shipment date…"
        submitLabel="Send bulk enquiry"
        successMessage="Bulk enquiry sent to our export desk."
      />
    </div>
  );
}
