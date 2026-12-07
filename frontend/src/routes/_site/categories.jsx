import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Image } from "@/components/ui/image";
import { getCategories } from "@/lib/public.functions";

export const Route = createFileRoute("/_site/categories")({
  loader: async () => ({ categories: await getCategories() }),
  head: () => ({
    meta: [
      { title: "Fodder categories — hayfeed.pk" },
      {
        name: "description",
        content:
          "Alfalfa, wheat straw, rice straw, peanut haulm, chickpea straw, corn silage and other hay products on Pakistan's fodder marketplace.",
      },
    ],
  }),
  component: CategoriesPage,
});

function CategoriesPage() {
  const { categories } = Route.useLoaderData();

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">Categories</p>
        <h1 className="mt-2 font-heading text-4xl sm:text-5xl">Every kind of fodder</h1>
        <p className="mt-3 text-muted-foreground">
          From first-cut lucerne to export-baled rice straw — pick a category to see what is on the
          floor today.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <Link
            key={c.id}
            to="/marketplace"
            search={{ category: c.slug }}
            className="group overflow-hidden rounded-2xl border border-border/70 bg-card transition-shadow hover:shadow-[0_20px_50px_-35px_rgba(26,22,20,0.55)]"
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-secondary/70 via-card to-emerald-100/40">
              <Image
                src={c.image}
                alt={c.name}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </div>
            <div className="p-5">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-heading text-2xl">{c.name}</h2>
                {c.name_urdu && (
                  <span className="text-sm text-accent" dir="rtl">
                    {c.name_urdu}
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{c.description}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                Browse {c.name.split(" ")[0]} <ArrowRight className="h-4 w-4" strokeWidth={1.7} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}