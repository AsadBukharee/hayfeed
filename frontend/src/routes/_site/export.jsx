import { createFileRoute } from "@tanstack/react-router";
import { Container, FileCheck2, Ship } from "lucide-react";
import ListingGrid from "@/components/marketplace/ListingGrid";
import ExportInquiryForm from "@/components/export/ExportInquiryForm";
import { searchListings } from "@/lib/public.functions";

export const Route = createFileRoute("/_site/export")({
  loader: async () => {
    const result = await searchListings({ data: { exportOnly: true, limit: 12 } });
    return { result };
  },
  head: () => ({
    meta: [
      { title: "Export & wholesale fodder — hayfeed.pk" },
      {
        name: "description",
        content:
          "Export-ready hay and fodder from Pakistan: container volumes, bale specifications and bulk pricing. Send a bulk enquiry to the export desk.",
      },
    ],
  }),
  component: ExportPage,
});

const steps = [
  { icon: FileCheck2, title: "Send your requirement", body: "Tell us product, bale size, moisture spec and volume." },
  { icon: Container, title: "Confirm the lot", body: "We match you with export-ready sellers and confirm pricing." },
  { icon: Ship, title: "Ship from Pakistan", body: "Sellers handle documentation and loading; shipping is arranged with you." },
];

function ExportPage() {
  const { result } = Route.useLoaderData();

  return (
    <div>
      <section className="meadow relative isolate overflow-hidden">
        <div className="sun-rays pointer-events-none absolute inset-0 -z-10" />
        <div className="glass-floor pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[24%]" />
        <div className="mx-auto grid w-full max-w-7xl items-center gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-20">
          <div>
            <span className="glass-screen relative inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-800">
              <Ship className="h-3.5 w-3.5" strokeWidth={1.8} /> Export desk
            </span>
            <h1 className="mt-5 max-w-2xl font-heading text-4xl leading-tight text-[#143626] sm:text-6xl">
              Pakistani fodder, packed for the world
            </h1>
            <p className="mt-4 max-w-xl text-[#2c4a3a]">
              Compressed bales, container volumes and documented specifications — from growers and
              traders who already supply overseas buyers.
            </p>
          </div>
          <div className="relative mx-auto aspect-[5/4] w-full max-w-md">
            <img
              src="/img/3d/export-stack.webp"
              alt="Baled rice straw on a pallet beside a shipping container"
              width="1000"
              height="1000"
              className="animate-drift absolute inset-0 h-full w-full object-contain drop-shadow-[0_24px_22px_rgba(30,70,45,0.28)]"
            />
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.35fr_0.65fr]">
          <div>
            <h2 className="font-heading text-3xl">Export-ready lots</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {result.total} listing{result.total === 1 ? "" : "s"} marked export-ready by the seller.
            </p>
            <div className="mt-6">
              <ListingGrid items={result.items} columns={3} />
            </div>
          </div>

          <div className="lg:sticky lg:top-24 lg:self-start">
            <ExportInquiryForm />
          </div>
        </div>

        <section className="mt-16 rounded-3xl border border-border/70 bg-secondary/40 burlap p-7 sm:p-10">
          <h2 className="font-heading text-3xl">How an export order works</h2>
          <div className="mt-7 grid gap-5 md:grid-cols-3">
            {steps.map((s, i) => (
              <div key={s.title} className="rounded-2xl border border-border/70 bg-card p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <s.icon className="h-5 w-5" strokeWidth={1.6} />
                </span>
                <h3 className="mt-4 font-heading text-xl">
                  {i + 1}. {s.title}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.body}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}