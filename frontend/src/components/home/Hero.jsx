import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Wheat } from "lucide-react";
import HeroScreens from "@/components/home/HeroScreens";
import { money, unitLabel } from "@/lib/format";
import { useT } from "@/lib/i18n";

// Three.js is loaded on its own, after the text and the search are already usable.
const HeroStage3D = lazy(() => import("@/components/home/stage/HeroStage3D"));

export default function Hero({ activity = [] }) {
  const t = useT();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [stage, setStage] = useState("waiting");

  useEffect(() => setStage("on"), []);
  const stageUnavailable = useCallback(() => setStage("off"), []);

  const submit = (e) => {
    e.preventDefault();
    navigate({ to: "/marketplace", search: { q: q.trim() || undefined } });
  };

  const price = (x) => `${money(x.unit_price)}/${unitLabel(x.unit)}`;
  const tickerItems = activity.slice(0, 14).map((x) => `${x.title} · ${price(x)}${x.city ? " · " + x.city : ""}`);

  return (
    <section className="meadow relative isolate overflow-hidden">
      <div className="sun-rays pointer-events-none absolute inset-0 -z-10" />
      <div className="glass-floor pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[22%]" />

      {/* Live 3D objects: across the left half on desktop, across the top on small screens */}
      <div className="absolute inset-x-0 top-0 h-[300px] lg:inset-0 lg:h-auto">
        {stage === "on" && (
          <Suspense fallback={null}>
            <HeroStage3D onUnavailable={stageUnavailable} />
          </Suspense>
        )}
        {stage === "off" && (
          <img
            src="/img/3d/hay-bale.webp"
            alt=""
            className="absolute left-[4%] top-1/2 w-[min(42%,420px)] -translate-y-1/2 drop-shadow-xl"
          />
        )}
      </div>

      <div className="relative mx-auto w-full max-w-7xl px-4 pb-8 pt-[270px] sm:px-6 lg:grid lg:min-h-[640px] lg:grid-cols-[0.82fr_1.18fr] lg:items-center lg:px-8 lg:pb-10 lg:pt-10">
        <div className="hidden lg:block" />
        <HeroScreens
          t={t}
          query={q}
          onQuery={setQ}
          onSubmit={submit}
          listing={activity[0]}
          priceLabel={activity[0] ? price(activity[0]) : ""}
        />
      </div>

      {tickerItems.length > 0 && (
        <div className="relative mx-auto w-full max-w-7xl px-4 pb-8 sm:px-6 lg:px-8">
          <div className="glass-card flex items-center gap-3 overflow-hidden rounded-2xl px-4 py-2.5">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75 motion-reduce:hidden" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>
            <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700">
              {t("hero.live")}
            </span>
            <div className="relative flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
              <div className="marquee-track flex w-max gap-8 whitespace-nowrap text-sm text-[#2c4a3a]" dir="ltr">
                {[...tickerItems, ...tickerItems].map((it, i) => (
                  <span key={i} className="inline-flex items-center gap-2" aria-hidden={i >= tickerItems.length}>
                    <Wheat className="h-3.5 w-3.5 text-amber-600" strokeWidth={1.8} />
                    {it}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
