import { createFileRoute } from "@tanstack/react-router";
import { Mail, MapPin, Phone } from "lucide-react";
import MessageForm from "@/components/common/MessageForm";

export const Route = createFileRoute("/_site/contact")({
  head: () => ({
    meta: [
      { title: "Contact hayfeed.pk" },
      {
        name: "description",
        content: "Questions about buying, selling or exporting fodder? Contact the hayfeed.pk team.",
      },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">Contact</p>
          <h1 className="mt-2 font-heading text-4xl sm:text-5xl">Let's talk fodder</h1>
          <p className="mt-4 max-w-md text-muted-foreground">
            Whether you are a grower listing your first harvest, a dairy buying by the truckload, or
            an exporter sourcing containers — we answer every message.
          </p>

          <div className="mt-8 space-y-4 text-sm">
            <p className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-primary">
                <MapPin className="h-4 w-4" strokeWidth={1.7} />
              </span>
              Lahore, Punjab, Pakistan
            </p>
            <p className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-primary">
                <Mail className="h-4 w-4" strokeWidth={1.7} />
              </span>
              <a href="mailto:hello@hayfeed.pk" className="hover:underline">
                hello@hayfeed.pk
              </a>
            </p>
            <p className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-primary">
                <Phone className="h-4 w-4" strokeWidth={1.7} />
              </span>
              Our team replies to messages within one working day.
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-border/70 bg-card p-6 sm:p-8">
          <h2 className="font-heading text-2xl">Send us a message</h2>
          <MessageForm
            type="contact"
            idPrefix="c"
            messageLabel="How can we help?"
            messagePlaceholder="Tell us what you need…"
            submitLabel="Send message"
            successMessage="Message sent — we'll get back to you shortly."
          />
        </div>
      </div>
    </div>
  );
}
