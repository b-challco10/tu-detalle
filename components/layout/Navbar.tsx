"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CircleHelp,
  Heart,
  Home,
  Info,
  LayoutTemplate,
  MoreHorizontal,
  Sparkles,
  X,
  Plus,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

const navLinks = [
  { href: "/", label: "Inicio", icon: Home, mobilePrimary: true },
  {
    href: "/plantillas",
    label: "Plantillas",
    icon: LayoutTemplate,
    mobilePrimary: true,
  },
  { href: "/blog", label: "Blog", icon: BookOpen, mobilePrimary: true },
  {
    href: "/#como-funciona",
    label: "Cómo funciona",
    icon: Sparkles,
    mobilePrimary: false,
  },
  { href: "/faq", label: "FAQ", icon: CircleHelp, mobilePrimary: false },
  { href: "/sobre", label: "Sobre", icon: Info, mobilePrimary: false },
];
const mobileTabs = [
  { href: "/", label: "Inicio", icon: Home },
  { href: "/blog", label: "Blog", icon: BookOpen },
  { href: "/plantillas", label: "Crear", icon: Plus, cta: true }, // centro
  { href: "/faq", label: "FAQ", icon: CircleHelp },
];
const MOBILE_H = 66; // alto de la barra
const NOTCH_R = 29; // radio del recorte (burbuja 52px + 4px de holgura)
const FILLET = 8; // redondeo de las esquinas del recorte
const NOTCH_CY = 6; // cuánto baja el centro de la burbuja respecto al borde

function geometry(W: number, n: number) {
  const r = MOBILE_H / 2;
  const x = Math.sqrt((NOTCH_R + FILLET) ** 2 - (FILLET - NOTCH_CY) ** 2);
  // padding lateral para que el recorte nunca choque con la curva de la píldora
  const pad = Math.max(12, (r + x - W / (2 * n)) / (1 - 1 / n));
  const colW = (W - 2 * pad) / n;
  return { r, x, pad, colW };
}

function buildPath(W: number, cx: number, g: ReturnType<typeof geometry>) {
  const { r, x } = g;
  const H = MOBILE_H;
  const k = NOTCH_R / (NOTCH_R + FILLET);
  const px = x * k;
  const py = NOTCH_CY + (FILLET - NOTCH_CY) * k;
  return [
    `M ${r} 0`,
    `H ${cx - x}`,
    `A ${FILLET} ${FILLET} 0 0 1 ${cx - px} ${py}`,
    `A ${NOTCH_R} ${NOTCH_R} 0 0 0 ${cx + px} ${py}`,
    `A ${FILLET} ${FILLET} 0 0 1 ${cx + x} 0`,
    `H ${W - r}`,
    `A ${r} ${r} 0 0 1 ${W - r} ${H}`,
    `H ${r}`,
    `A ${r} ${r} 0 0 1 ${r} 0`,
    "Z",
  ].join(" ");
}
export function Navbar() {
  const [moreOpen, setMoreOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href.includes("#")) return false;
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  const primaryLinks = navLinks.filter((l) => l.mobilePrimary);
  const overflowLinks = navLinks.filter(
    (l) => !mobileTabs.some((t) => t.href === l.href),
  );
  const overflowActive = overflowLinks.some((l) => isActive(l.href));
  const total = mobileTabs.length + 1;
  const activeIndex =
    moreOpen || overflowActive
      ? mobileTabs.length
      : Math.max(
          0,
          mobileTabs.findIndex((t) => isActive(t.href)),
        );

  const BubbleIcon =
    activeIndex < mobileTabs.length
      ? mobileTabs[activeIndex].icon
      : moreOpen
        ? X
        : MoreHorizontal;

  const barRef = useRef<HTMLDivElement>(null);
  const glassRef = useRef<HTMLDivElement>(null);
  const strokeRef = useRef<SVGPathElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const spring = useRef({ cur: activeIndex, vel: 0 });
  const [barW, setBarW] = useState(352);
  const g = geometry(barW, total);

  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBarW(el.offsetWidth));
    ro.observe(el);
    setBarW(el.offsetWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const geo = geometry(barW, total);
    const apply = (t: number) => {
      const raw = geo.pad + (t + 0.5) * geo.colW;
      const cx = Math.min(Math.max(raw, geo.r + geo.x), barW - geo.r - geo.x);
      const d = buildPath(barW, cx, geo);
      if (glassRef.current) glassRef.current.style.clipPath = `path('${d}')`;
      strokeRef.current?.setAttribute("d", d);
      if (bubbleRef.current)
        bubbleRef.current.style.transform = `translateX(${cx}px)`;
    };

    const s = spring.current;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.032);
      last = now;
      s.vel += (170 * (activeIndex - s.cur) - 15 * s.vel) * dt; // resorte
      s.cur += s.vel * dt;
      apply(s.cur);
      if (Math.abs(activeIndex - s.cur) > 0.001 || Math.abs(s.vel) > 0.001) {
        raf = requestAnimationFrame(step);
      } else {
        s.cur = activeIndex;
        s.vel = 0;
        apply(s.cur);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [activeIndex, barW, total]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!moreOpen) return;
    const onClick = (e: MouseEvent | TouchEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("touchstart", onClick);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("touchstart", onClick);
    };
  }, [moreOpen]);

  return (
    <>
      {/* ================= DESKTOP ================= */}
      <header className="pointer-events-none fixed inset-x-0 top-[calc(var(--banner-h)+1rem)] z-50 hidden justify-center px-6 md:flex">
        <nav
          className={`pointer-events-auto flex w-full max-w-5xl items-center justify-between rounded-full border border-white/10 py-2 pl-4 pr-2 backdrop-blur-xl transition-all duration-300 ${
            scrolled
              ? "bg-[#080810]/70 shadow-[0_4px_30px_rgba(0,0,0,0.25)]"
              : "bg-[#080810]/30 shadow-none"
          }`}
        >
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 via-cyan-400 to-emerald-400 shadow-[0_0_20px_rgba(34,211,238,0.35)]">
              <Heart className="h-4 w-4 text-white" fill="currentColor" />
            </div>
            <span className="text-lg font-bold text-white">
              Tu
              <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent">
                Detalle
              </span>
            </span>
          </Link>

          {/* Links */}
          <ul className="flex items-center gap-1">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={`block rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200 ${
                      active
                        ? "bg-cyan-400/10 text-cyan-300"
                        : "text-slate-300 hover:bg-white/5 hover:text-cyan-300"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* CTA */}
          <Link
            href="/plantillas"
            className="btn-gradient-animated group flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:scale-[1.03]"
          >
            Crear ahora
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </nav>
      </header>
      {/* ================= MÓVIL ================= */}
      <header className="pointer-events-none fixed inset-x-0 bottom-3 z-50 flex justify-center px-1.5 pb-[env(safe-area-inset-bottom)] md:hidden">
        <div
          ref={moreRef}
className="pointer-events-auto relative w-full max-w-[480px]"        >
          <div ref={barRef} className="relative" style={{ height: MOBILE_H }}>
            {/* Glass recortado */}
            <div
              ref={glassRef}
              aria-hidden
              className={`absolute inset-0 backdrop-blur-xl transition-colors duration-300 ${
                scrolled ? "bg-[#080810]/80" : "bg-[#080810]/55"
              }`}
            />
            {/* Borde que sigue la forma del recorte */}
            <svg
              aria-hidden
              width={barW}
              height={MOBILE_H}
              className="pointer-events-none absolute inset-0 overflow-visible"
            >
              <path
                ref={strokeRef}
                fill="none"
                stroke="rgba(255,255,255,0.15)"
                strokeWidth={1}
              />
            </svg>

            {/* Burbuja flotante (glass) */}
            <div
              ref={bubbleRef}
              className="pointer-events-none absolute left-0 top-0 h-0 w-0"
            >
<span className="absolute -left-[24px] -top-[18px] flex h-[48px] w-[48px] items-center justify-center rounded-full border border-white/25 bg-[#080810]/60 bg-[image:linear-gradient(rgba(34,211,238,0.2),rgba(34,211,238,0.2))] text-cyan-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_0_24px_rgba(34,211,238,0.25)] backdrop-blur-xl">                <BubbleIcon
                  key={`${activeIndex}-${moreOpen}`}
                  className="nav-pop h-6 w-6"
                />
              </span>
            </div>

            {/* Botones */}
            <nav
              className="relative flex h-full"
              style={{ paddingLeft: g.pad, paddingRight: g.pad }}
            >
              {mobileTabs.map((tab, i) => {
                const active = i === activeIndex;
                const Icon = tab.icon;
                const hidden = active ? "translate-y-2 scale-50 opacity-0" : "";
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className={`relative flex flex-1 flex-col items-center justify-end gap-1 pb-2.5 text-xs font-medium transition-colors ${
                      active
                        ? "text-cyan-300 before:absolute before:inset-x-0 before:-top-5 before:h-5 before:content-['']"
                        : "text-slate-300 active:text-cyan-200"
                    }`}
                  >
                    {tab.cta ? (
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-full bg-cyan-400/15 text-cyan-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-all duration-300 ${hidden}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                    ) : (
                      <Icon
                        className={`h-6 w-6 shrink-0 transition-all duration-300 ${hidden}`}
                      />
                    )}
                    {tab.label}
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                aria-label="Más opciones"
                aria-expanded={moreOpen}
                className={`relative flex flex-1 flex-col items-center justify-end gap-1 pb-2.5 text-xs font-medium transition-colors ${
                  activeIndex === mobileTabs.length
                    ? "text-cyan-300 before:absolute before:inset-x-0 before:-top-5 before:h-5 before:content-['']"
                    : "text-slate-300 active:text-cyan-200"
                }`}
              >
                <MoreHorizontal
                  className={`h-6 w-6 shrink-0 transition-all duration-300 ${
                    activeIndex === mobileTabs.length
                      ? "translate-y-2 scale-50 opacity-0"
                      : ""
                  }`}
                />
                Más
              </button>
            </nav>
          </div>

          {/* Menú desplegable */}
          <div
            className={`absolute bottom-full right-0 mb-8 w-72 origin-bottom-right rounded-3xl border border-white/15 bg-[#080810]/95 p-2 shadow-[0_-20px_50px_rgba(0,0,0,0.6)] backdrop-blur-xl transition-all duration-200 ${
              moreOpen
                ? "scale-100 opacity-100"
                : "pointer-events-none scale-95 opacity-0"
            }`}
          >
            {overflowLinks.map((link) => {
              const active = isActive(link.href);
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMoreOpen(false)}
                  className={`flex items-center gap-3 rounded-2xl px-4 py-3.5 text-base font-medium transition-colors ${
                    active
                      ? "bg-cyan-400/10 text-cyan-300"
                      : "text-slate-200 active:bg-white/10"
                  }`}
                >
                  <Icon className="h-5 w-5 text-cyan-300" />
                  {link.label}
                </Link>
              );
            })}

            <Link
              href="/plantillas"
              onClick={() => setMoreOpen(false)}
              className="btn-gradient-animated mt-1 flex items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-base font-semibold text-white shadow-lg shadow-cyan-500/20"
            >
              Crear ahora
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}
