import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, Handshake, Leaf, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_site/about")({
  head: () => ({
    meta: [
      { title: "About hayfeed.pk — Pakistan's fodder marketplace" },
      {
        name: "description",
        content:
          "hayfeed.pk connects Pakistan's fodder growers, traders and exporters directly with the farms and dairies that need feed.",
      },
    ],
  }),
  component: AboutPage,
});

const values = [
  {
    icon: Handshake,
    title: "Direct trade",
    body: "No middle layer between the grower and the buyer. The price you see is the seller's price.",
  },
  {
    icon: ShieldCheck,
    title: "Verification first",
    body: "Phone and business checks before a seller is badged, and a record of every review kept public.",
  },
  {
    icon: Leaf,
    title: "Built for fodder",
    body: "Bale weights, moisture, packaging and transport — the details that actually decide a fodder deal.",
  },
];

function AboutPage() {
  return (
    <div>
      <section className="mx-auto w-full max-w-7xl px-4 pb-6 pt-14 sm:px-6 lg:px-8 lg:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">Our story</p>
            <h1 className="mt-2 font-heading text-4xl leading-tight sm:text-5xl">
              Built in the field, not in a boardroom
            </h1>
            <p className="mt-5 text-muted-foreground">
              Fodder has always been sold on trust and a phone call. A farmer with a good harvest
              relies on word of mouth; a dairy owner drives to three villages hoping to find dry
              bales at a fair weight.
            </p>
            <p className="mt-4 text-muted-foreground">
              hayfeed.pk puts that whole trade on one floor. Growers list what they have cut, with the
              bale weight and moisture written down. Buyers compare, order online or call directly —
              and both sides can see who they are dealing with.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild className="rounded-full px-6">
                <Link to="/marketplace">
                  Browse the marketplace <ArrowRight className="ml-1.5 h-4 w-4" strokeWidth={1.8} />
                </Link>
              </Button>
              <Button asChild variant="outline" className="rounded-full px-6">
                <Link to="/contact">Talk to us</Link>
              </Button>
            </div>
          </div>
          <div className="meadow relative aspect-[4/3] overflow-hidden rounded-3xl border border-white">
            <div className="sun-rays absolute inset-0" />
            <div className="glass-floor absolute inset-x-0 bottom-0 h-[28%]" />
            <img
              src="/img/3d/truck.webp"
              alt="A truck loaded with hay bales"
              width="1000"
              height="1000"
              className="animate-drift absolute inset-0 h-full w-full object-contain p-4 drop-shadow-[0_24px_22px_rgba(30,70,45,0.28)]"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-5 md:grid-cols-3">
          {values.map((v) => (
            <div key={v.title} className="rounded-2xl border border-border/70 bg-card p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                <v.icon className="h-5 w-5" strokeWidth={1.6} />
              </span>
              <h2 className="mt-4 font-heading text-2xl">{v.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{v.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 rounded-3xl bg-primary p-8 text-primary-foreground sm:p-12 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <h2 className="font-heading text-3xl">How verification works</h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-primary-foreground/75">
              A seller submits their mobile number, farm or business name and location. Our team
              reviews the details, and where documents are provided we check those too. Only then
              does the verified badge appear on their listings and profile.
            </p>
          </div>
          <ul className="space-y-3 text-sm text-primary-foreground/90">
            <li className="flex gap-2">
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={2} />
              Phone number confirmed
            </li>
            <li className="flex gap-2">
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={2} />
              Business details reviewed by our team
            </li>
            <li className="flex gap-2">
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={2} />
              Public rating from delivered orders only
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}