import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowUpRight, BadgeCheck, MapPin, MessageCircle, Search, Truck, Wheat } from "lucide-react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { Button } from "@/components/ui/button";
import { money, unitLabel } from "@/lib/format";
import { useT } from "@/lib/i18n";

const EASE = [0.22, 1, 0.36, 1];
const rise = (delay = 0) => ({
  initial: { opacity: 0, y: 26 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease: EASE, delay },
});

/**
 * The 3D scene: transparent renders on frosted glass, layered at different depths.
 * Moving the pointer tilts the whole stage and slides the layers against each other.
 */
function HeroStage({ listing, t }) {
  const reduceMotion = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 70, damping: 16 });
  const sy = useSpring(py, { stiffness: 70, damping: 16 });

  const rotateY = useTransform(sx, [-0.5, 0.5], [-9, 9]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [7, -7]);
  const nearX = useTransform(sx, [-0.5, 0.5], [-26, 26]);
  const nearY = useTransform(sy, [-0.5, 0.5], [-18, 18]);
  const farX = useTransform(sx, [-0.5, 0.5], [14, -14]);
  const farY = useTransform(sy, [-0.5, 0.5], [10, -10]);

  const onMove = (e) => {
    if (reduceMotion || e.pointerType === "touch") return;
    const box = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - box.left) / box.width - 0.5);
    py.set((e.clientY - box.top) / box.height - 0.5);
  };
  const onLeave = () => {
    px.set(0);
    py.set(0);
  };

  return (
    <div
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="relative mx-auto aspect-square w-full max-w-[540px] [perspective:1200px]"
    >
      <motion.div style={{ rotateX, rotateY, transformStyle: "preserve-3d" }} className="absolute inset-0">
        {/* glass disc the bales stand on */}
        <motion.div
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, ease: EASE, delay: 0.15 }}
          className="glass-dark absolute inset-x-[4%] bottom-[9%] top-[30%] rounded-[50%]"
          style={{ transform: "translateZ(-60px)" }}
        />
        <motion.div
          style={{ x: farX, y: farY }}
          className="absolute -right-[2%] top-[4%] h-[30%] w-[30%] rounded-full bg-amber-300/40 blur-2xl"
        />

        {/* the hay */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.88 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 1, ease: EASE, delay: 0.25 }}
          className="absolute inset-[2%]"
          style={{ transform: "translateZ(40px)" }}
        >
          <img
            src="/img/3d/hero-bales.webp"
            alt="Round and square hay bales with a wrapped silage bale"
            width="1100"
            height="1100"
            fetchPriority="high"
            className="animate-drift h-full w-full object-contain drop-shadow-[0_30px_30px_rgba(3,20,12,0.45)]"
          />
        </motion.div>

        {/* truck, further back */}
        <motion.div
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.9, ease: EASE, delay: 0.6 }}
          className="absolute -right-[4%] top-[1%] w-[34%]"
        >
          <motion.img
            src="/img/3d/truck.webp"
            alt=""
            width="1000"
            height="1000"
            style={{ x: farX, y: farY }}
            className="animate-float-slow w-full drop-shadow-[0_18px_18px_rgba(3,20,12,0.4)]"
          />
        </motion.div>

        {/* glass card: trust */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE, delay: 0.75 }}
          className="absolute left-0 top-[9%]"
        >
          <motion.div
            style={{ x: nearX, y: nearY }}
            className="glass-dark flex items-center gap-3 rounded-2xl px-4 py-3 text-[#FBF7EC]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-300/25 text-emerald-100">
              <BadgeCheck className="h-5 w-5" strokeWidth={1.8} />
            </span>
            <span className="text-sm font-medium leading-tight">{t("hero.verifiedSellers")}</span>
          </motion.div>
        </motion.div>

        {/* glass card: a real listing from the floor */}
        {listing && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.9 }}
            className="absolute bottom-[2%] right-0 w-[62%] max-w-[300px]"
          >
            <motion.div style={{ x: nearX, y: nearY }}>
              <Link
                to="/products/$productId"
                params={{ productId: listing.id }}
                className="glass-dark group block rounded-2xl p-4 text-[#FBF7EC] transition-colors hover:border-amber-200/60"
              >
                <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-200">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75 motion-reduce:hidden" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
                  </span>
                  {t("home.freshFloor")}
                </p>
                <p className="mt-1.5 line-clamp-1 text-sm font-medium">{listing.title}</p>
                <div className="mt-1 flex items-end justify-between gap-2">
                  <p className="font-heading text-2xl leading-none text-amber-200">
                    {money(listing.unit_price)}
                    <span className="ml-1 font-body text-[11px] text-[#EFE6D6]/75">/ {unitLabel(listing.unit)}</span>
                  </p>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#EFE6D6]/80">
                    <MapPin className="h-3 w-3" strokeWidth={1.8} />
                    {listing.city}
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            </motion.div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

export default function Hero({ categories = [], activity = [] }) {
  const t = useT();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");

  const submit = (e) => {
    e.preventDefault();
    navigate({
      to: "/marketplace",
      search: { q: q.trim() || undefined, category: category || undefined },
    });
  };

  const tickerItems = activity
    .slice(0, 14)
    .map((x) => `${x.title} · ${money(x.unit_price)}/${unitLabel(x.unit)}${x.city ? " · " + x.city : ""}`);

  const badges = [
    { icon: BadgeCheck, label: t("hero.verifiedSellers") },
    { icon: MessageCircle, label: t("hero.whatsapp") },
    { icon: Truck, label: t("hero.delivery") },
  ];

  return (
    <section className="forest-mesh relative isolate overflow-hidden">
      <div className="aurora-blob pointer-events-none absolute -left-24 top-10 -z-10 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />
      <div
        className="aurora-blob pointer-events-none absolute right-1/4 top-1/2 -z-10 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl"
        style={{ animationDelay: "3s" }}
      />

      <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 pb-10 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-6 lg:px-8 lg:pb-14">
        <div>
          <motion.span
            {...rise(0)}
            className="inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-100 backdrop-blur"
          >
            <Wheat className="h-3.5 w-3.5" strokeWidth={1.8} />
            {t("hero.eyebrow")}
          </motion.span>

          <motion.h1
            {...rise(0.1)}
            className="mt-6 font-heading text-[2.7rem] leading-[1.06] text-[#FBF7EC] text-balance sm:text-6xl lg:text-[4.2rem]"
          >
            {t("hero.titlePre")}{" "}
            <span className="text-shimmer bg-gradient-to-r from-amber-200 via-yellow-100 to-amber-300 bg-clip-text italic text-transparent">
              {t("hero.titleEm")}
            </span>{" "}
            {t("hero.titlePost")}
          </motion.h1>

          <motion.p {...rise(0.2)} className="mt-5 max-w-xl text-base leading-relaxed text-[#EDE3D2]/90 sm:text-lg">
            {t("hero.subtitle")}
          </motion.p>

          <motion.form
            onSubmit={submit}
            role="search"
            {...rise(0.3)}
            className="glass-dark mt-8 grid gap-2 rounded-3xl p-2.5 transition focus-within:border-amber-200/70 sm:grid-cols-[1fr_190px_auto] sm:rounded-full"
          >
            <label className="flex items-center gap-2.5 rounded-2xl bg-[#FBF7EC]/95 px-4 sm:rounded-full">
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.8} />
              <span className="sr-only">{t("hero.search")}</span>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("hero.placeholder")}
                className="h-12 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/80"
              />
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label={t("hero.allCategories")}
              className="h-12 rounded-2xl border-0 bg-[#FBF7EC]/95 px-4 text-sm text-foreground outline-none sm:rounded-full"
            >
              <option value="">{t("hero.allCategories")}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
            <Button
              type="submit"
              className="h-12 rounded-2xl bg-amber-300 px-7 font-semibold text-[#143626] hover:bg-amber-200 sm:rounded-full"
            >
              {t("hero.search")}
            </Button>
          </motion.form>

          <motion.ul {...rise(0.4)} className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-[13px] text-[#EFE6D6]/90">
            {badges.map((b) => (
              <li key={b.label} className="inline-flex items-center gap-2">
                <b.icon className="h-4 w-4 text-amber-300" strokeWidth={1.7} /> {b.label}
              </li>
            ))}
          </motion.ul>
        </div>

        <HeroStage listing={activity[0]} t={t} />
      </div>

      {tickerItems.length > 0 && (
        <div className="mx-auto w-full max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
          <div className="glass-dark flex items-center gap-3 overflow-hidden rounded-2xl px-4 py-2.5">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
            <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-200">
              {t("hero.live")}
            </span>
            <div className="relative flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
              <div className="marquee-track flex w-max gap-8 whitespace-nowrap text-sm text-[#EFE6D6]/90" dir="ltr">
                {[...tickerItems, ...tickerItems].map((it, i) => (
                  <span key={i} className="inline-flex items-center gap-2" aria-hidden={i >= tickerItems.length}>
                    <Wheat className="h-3.5 w-3.5 text-amber-300/80" strokeWidth={1.8} />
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
