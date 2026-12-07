import { useEffect, useRef } from "react";
import gsap from "gsap";
import { BadgeCheck, MessageCircle, Search, Truck, Wheat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SEEDS } from "@/components/home/stage/seeds";

const between = (a, b) => a + Math.random() * (b - a);

// Resting pose of each category screen (desktop). They stand behind and to the right of the
// main screen, each a little deeper than the last.
const POSES = {
  hay: { rotationY: -17, scale: 0.94 },
  seeds: { rotationY: -20, scale: 0.88 },
  cotton: { rotationY: -15, scale: 0.9 },
};

function MiniScreen({ id, eyebrow, title, image, className, children }) {
  return (
    <div
      data-screen={id}
      className={`glass-screen relative rounded-3xl p-3 sm:p-4 lg:absolute lg:w-[31%] ${className}`}
    >
      <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-emerald-700/80 sm:text-[10px]">{eyebrow}</p>
      <p className="font-heading text-lg leading-tight text-[#173d2a] sm:text-xl">{title}</p>
      <div className="relative mt-2 overflow-hidden rounded-2xl bg-gradient-to-br from-white/80 to-emerald-50/70">
        <img src={image} alt="" width="720" height="720" loading="lazy" className="mx-auto aspect-[4/3] w-full object-contain p-1 lg:aspect-[16/10]" />
      </div>
      {children}
    </div>
  );
}

const Chips = ({ items }) => (
  <div className="mt-2.5 hidden flex-wrap gap-1.5 sm:flex">
    {items.map((item) => (
      <span key={item.label} className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-2 py-0.5 text-[10px] font-medium text-[#24513a]">
        {item.color && <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />}
        {item.label}
      </span>
    ))}
  </div>
);

/**
 * The glass half of the hero: the main marketplace screen (a real, working search) and three
 * category screens. Every screen drifts on its own GSAP timeline; now and then one category
 * steps forward for a moment while the main screen keeps its place.
 */
export default function HeroScreens({ t, query, onQuery, onSubmit, listing, priceLabel }) {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const media = gsap.matchMedia();

    media.add("(min-width: 1024px)", () => {
      const main = root.querySelector("[data-screen='main']");
      const others = Object.keys(POSES).map((id) => ({ id, el: root.querySelector(`[data-screen='${id}']`), base: POSES[id] }));
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      gsap.set(main, { transformPerspective: 1500, rotationY: -9, rotationX: 2, transformOrigin: "30% 50%" });
      for (const { el, base } of others) gsap.set(el, { transformPerspective: 1300, ...base, transformOrigin: "50% 50%" });
      if (still) return undefined;

      let focused = false;
      let promoted = null;

      // Each screen wanders through depth on its own clock.
      const wander = (screen) => {
        screen.tween = gsap.to(screen.el, {
          x: between(-10, 12),
          y: between(-12, 12),
          z: between(-70, 20),
          rotationY: screen.base.rotationY + between(-4, 4),
          rotationX: between(-2, 3),
          scale: screen.base.scale * between(0.96, 1.04),
          duration: between(3.2, 5.6),
          delay: between(0.2, 1.8),
          ease: "sine.inOut",
          onComplete: () => wander(screen),
        });
      };
      others.forEach(wander);

      const drift = () => {
        if (focused) return;
        main.driftTween = gsap.to(main, {
          y: between(-7, 7),
          rotationY: between(-11, -7),
          rotationX: between(1, 3),
          duration: between(4.5, 7),
          ease: "sine.inOut",
          onComplete: drift,
        });
      };
      drift();

      // Occasionally one category steps into the foreground, then returns.
      const promote = () => {
        gsap.delayedCall(between(5, 9), () => {
          if (!focused) {
            const choices = others.filter((screen) => screen !== promoted);
            const screen = choices[Math.floor(Math.random() * choices.length)];
            promoted = screen;
            screen.tween?.kill();
            gsap
              .timeline({ onComplete: () => wander(screen) })
              .set(screen.el, { zIndex: 40 })
              .to(screen.el, { x: -34, y: 0, z: 90, rotationY: -7, rotationX: 0, scale: 1.06, duration: 1.2, ease: "power3.out" })
              .to(screen.el, { z: 0, scale: screen.base.scale, rotationY: screen.base.rotationY, x: 0, duration: 1.3, ease: "power2.inOut" }, "+=2.6")
              .set(screen.el, { zIndex: "" });
          }
          promote();
        });
      };
      promote();

      // Typing in a tilted form is awkward: the main screen squares up while it has focus.
      const onFocus = () => {
        focused = true;
        main.driftTween?.kill();
        gsap.to(main, { rotationY: 0, rotationX: 0, y: 0, duration: 0.6, ease: "power2.out" });
      };
      const onBlur = () => {
        focused = false;
        drift();
      };
      main.addEventListener("focusin", onFocus);
      main.addEventListener("focusout", onBlur);
      return () => {
        main.removeEventListener("focusin", onFocus);
        main.removeEventListener("focusout", onBlur);
      };
    });

    return () => media.revert();
  }, []);

  const tiles = [
    { icon: BadgeCheck, label: t("hero.verifiedSellers") },
    { icon: MessageCircle, label: t("hero.whatsapp") },
    { icon: Truck, label: t("hero.delivery") },
  ];
  const seedChips = ["wheat", "corn", "sunflower", "soybean", "chickpea", "peanut", "rice"].map((key) => ({
    label: key[0].toUpperCase() + key.slice(1),
    color: SEEDS[key].streak && key === "sunflower" ? "#4a4440" : SEEDS[key].color,
  }));

  return (
    <div ref={rootRef} className="relative lg:h-[540px]">
      {/* Main marketplace screen */}
      <div
        data-screen="main"
        className="glass-screen floor-reflect relative z-30 rounded-[1.75rem] p-5 sm:p-7 lg:absolute lg:left-0 lg:top-[7%] lg:w-[62%]"
      >
        <p className="flex items-center gap-2 font-heading text-xl text-[#173d2a]">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Wheat className="h-3.5 w-3.5" strokeWidth={1.8} />
          </span>
          hayfeed<span className="-mx-2 text-accent">.</span>pk
        </p>
        <h1 className="mt-4 font-heading text-[2.3rem] leading-[1.05] text-[#143626] text-balance sm:text-5xl lg:text-[2.9rem]">
          {t("hero.titlePre")}{" "}
          <span className="text-shimmer bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-600 bg-clip-text italic text-transparent">
            {t("hero.titleEm")}
          </span>{" "}
          {t("hero.titlePost")}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#2c4a3a]/90">{t("hero.subtitle")}</p>

        <form onSubmit={onSubmit} role="search" className="mt-5 flex gap-2 rounded-full bg-white/85 p-1.5 shadow-inner ring-1 ring-emerald-900/10 focus-within:ring-2 focus-within:ring-primary/50">
          <label className="flex min-w-0 flex-1 items-center gap-2 pl-3">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.8} />
            <span className="sr-only">{t("hero.search")}</span>
            <input
              value={query}
              onChange={(e) => onQuery(e.target.value)}
              placeholder={t("hero.placeholder")}
              className="h-10 w-full min-w-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/80"
            />
          </label>
          <Button type="submit" className="h-10 rounded-full px-5">
            {t("hero.search")}
          </Button>
        </form>

        <ul className="mt-5 grid grid-cols-3 gap-2">
          {tiles.map((tile) => (
            <li key={tile.label} className="rounded-2xl bg-white/70 px-2 py-3 text-center ring-1 ring-white">
              <tile.icon className="mx-auto h-5 w-5 text-primary" strokeWidth={1.7} />
              <p className="mt-1.5 text-[11px] font-medium leading-tight text-[#173d2a]">{tile.label}</p>
            </li>
          ))}
        </ul>
      </div>

      {/* Category screens: decorative previews, hidden from assistive tech */}
      <div aria-hidden="true" className="mt-4 grid grid-cols-3 gap-3 lg:mt-0 lg:block">
        <MiniScreen id="hay" eyebrow="Category" title="Hay & Fodder" image="/img/3d/hay-bale.webp" className="z-[12] lg:left-[64%] lg:top-0">
          {listing && (
            <div className="mt-2.5 hidden items-end justify-between gap-2 sm:flex">
              <p className="line-clamp-1 text-[11px] text-[#2c4a3a]">{listing.title}</p>
              <p className="shrink-0 font-heading text-base leading-none text-amber-700">{priceLabel}</p>
            </div>
          )}
        </MiniScreen>
        <MiniScreen id="seeds" eyebrow="Category" title="Seeds" image="/img/3d/seed-bowl.webp" className="z-[11] lg:left-[70%] lg:top-[31%]">
          <Chips items={seedChips.slice(0, 5)} />
        </MiniScreen>
        <MiniScreen id="cotton" eyebrow="Category" title="Cotton" image="/img/3d/cotton.webp" className="z-[13] lg:left-[63%] lg:top-[61%]">
          <Chips items={[{ label: "Lint" }, { label: "Cottonseed" }, { label: "Bolls" }]} />
        </MiniScreen>
      </div>
    </div>
  );
}
