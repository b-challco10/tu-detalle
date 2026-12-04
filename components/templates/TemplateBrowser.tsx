"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Search, SearchX, X } from "lucide-react";

import type { Template } from "@/lib/templates/types";
import { TemplateGrid } from "./TemplateGrid";

// "Romántica" y "romantica" son lo mismo para la búsqueda
const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

// Para la dirección: "Día de la Madre" -> "dia-de-la-madre"
const slugify = (value: string) =>
  normalize(value)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const MAX_QUERY = 80;

// Coincide con TemplateGrid: 1 col (<md), 2 cols (md), 3 cols (xl)
function getPageSize() {
  if (typeof window === "undefined") return 12;
  if (window.innerWidth < 768) return 6;
  if (window.innerWidth < 1280) return 8;
  return 12;
}

interface Props {
  templates: Template[];
}

export function TemplateBrowser({ templates }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(""); // "" = todas
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const urlReady = useRef(false);

  /* ---------- categorías que existen, de la más usada a la menos ---------- */
  const categories = useMemo(() => {
    const counts = new Map<string, number>();

    for (const t of templates) {
      counts.set(t.category, (counts.get(t.category) ?? 0) + 1);
    }

    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"))
      .map(([name]) => name);
  }, [templates]);

  /* ---------- tamaño de página según la pantalla ---------- */
  useEffect(() => {
    const update = () => setPageSize(getPageSize());
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  /* ---------- leer ?q=, ?categoria= y ?pagina= al abrir la página ---------- */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const q = (params.get("q") ?? "").slice(0, MAX_QUERY);
    const c = params.get("categoria") ?? "";
    const p = parseInt(params.get("pagina") ?? "1", 10);

    if (q) setQuery(q);

    if (c) {
      const match = categories.find((name) => slugify(name) === slugify(c));
      if (match) setCategory(match);
    }

    if (Number.isFinite(p) && p > 1) setPage(p);
  }, [categories]);

  /* ---------- atajo: "/" enfoca el buscador ---------- */
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const typing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;

      if (e.key === "/" && !typing) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* ---------- filtrado ---------- */
  const terms = useMemo(
    () => normalize(query).split(/\s+/).filter(Boolean),
    [query]
  );

  // Busca en nombre, descripción y categoría. Todas las palabras deben aparecer.
  const matchesSearch = useMemo(
    () =>
      templates.map((t) => {
        const haystack = normalize(`${t.name} ${t.description} ${t.category}`);
        return terms.every((term) => haystack.includes(term));
      }),
    [templates, terms]
  );

  // Cuántas plantillas hay por categoría con la búsqueda actual
  const facetCounts = useMemo(() => {
    const counts = new Map<string, number>();

    templates.forEach((t, i) => {
      if (matchesSearch[i]) {
        counts.set(t.category, (counts.get(t.category) ?? 0) + 1);
      }
    });

    return counts;
  }, [templates, matchesSearch]);

  const totalMatching = matchesSearch.filter(Boolean).length;

  const filtered = useMemo(
    () =>
      templates.filter(
        (t, i) => matchesSearch[i] && (!category || t.category === category)
      ),
    [templates, matchesSearch, category]
  );

  /* ---------- paginación ---------- */
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const pageItems = filtered.slice(startIndex, startIndex + pageSize);

  function goToPage(n: number) {
    setPage(Math.min(Math.max(1, n), totalPages));
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------- guardar los filtros y la página en la dirección ---------- */
  useEffect(() => {
    // La primera vez solo se marca como lista, para no borrar lo que trae la URL
    if (!urlReady.current) {
      urlReady.current = true;
      return;
    }

    const params = new URLSearchParams();

    if (query.trim()) params.set("q", query.trim());
    if (category) params.set("categoria", slugify(category));
    if (currentPage > 1) params.set("pagina", String(currentPage));

    const qs = params.toString();
    const url = `${window.location.pathname}${qs ? `?${qs}` : ""}`;

    window.history.replaceState(null, "", url);
  }, [query, category, currentPage]);

  const hasFilters = Boolean(query.trim() || category);

  function clearAll() {
    setQuery("");
    setCategory("");
    setPage(1);
    inputRef.current?.focus();
  }

  return (
    <div>
      {/* ================= Buscador y filtros ================= */}
      <div className="rounded-3xl border border-white/10 bg-[#080810]/75 p-3 backdrop-blur-xl">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

          <input
            ref={inputRef}
            type="search"
            value={query}
            maxLength={MAX_QUERY}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar por nombre, ocasión o estilo…"
            aria-label="Buscar plantillas"
            autoComplete="off"
            enterKeyHint="search"
            className="w-full rounded-2xl border border-white/10 bg-white/[0.05] py-3.5 pl-12 pr-12 text-base text-white outline-none transition placeholder:text-slate-400 hover:border-white/20 focus:border-cyan-400/70 focus:shadow-[0_0_0_4px_rgba(34,211,238,0.12)] [&::-webkit-search-cancel-button]:hidden"
          />

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setPage(1);
                inputRef.current?.focus();
              }}
              aria-label="Borrar búsqueda"
              className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {categories.length > 1 && (
          <div
            role="group"
            aria-label="Filtrar por categoría"
            className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <Chip
              label="Todas"
              count={totalMatching}
              active={!category}
              onClick={() => {
                setCategory("");
                setPage(1);
              }}
            />

            {categories.map((name) => {
              const count = facetCounts.get(name) ?? 0;

              return (
                <Chip
                  key={name}
                  label={name}
                  count={count}
                  active={category === name}
                  disabled={count === 0 && category !== name}
                  onClick={() => {
                    setCategory(category === name ? "" : name);
                    setPage(1);
                  }}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* ================= Contador de resultados ================= */}
      <div
        ref={resultsRef}
        className="mt-6 flex scroll-mt-[calc(var(--banner-h)+1.5rem)] flex-wrap items-center justify-between gap-3 md:scroll-mt-[calc(var(--banner-h)+6rem)]"
      >
        <p aria-live="polite" className="text-sm text-slate-300">
          Mostrando{" "}
          <strong className="font-semibold text-white">
            {filtered.length === 0
              ? 0
              : `${startIndex + 1}–${startIndex + pageItems.length}`}
          </strong>{" "}
          de{" "}
          <strong className="font-semibold text-white">{filtered.length}</strong>{" "}
          {filtered.length === 1 ? "plantilla" : "plantillas"}
        </p>

        {hasFilters && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-sm text-slate-200 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
            Limpiar filtros
          </button>
        )}
      </div>

      {/* ================= Resultados ================= */}
      <div className="mt-6">
        {filtered.length > 0 ? (
          <>
            <TemplateGrid templates={pageItems} />
            <Pagination
              current={currentPage}
              total={totalPages}
              onChange={goToPage}
            />
          </>
        ) : (
          <div className="glass-card mx-auto flex max-w-lg flex-col items-center px-6 py-14 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600/30 via-cyan-400/25 to-emerald-400/25 text-cyan-200">
              <SearchX className="h-7 w-7" />
            </div>

            <h2 className="mt-5 text-xl font-semibold text-white">
              No encontramos plantillas
              {query.trim() ? ` para “${query.trim()}”` : ""}
            </h2>

            <p className="mt-2 text-sm text-slate-300">
              Prueba con otra palabra (por ejemplo “rosas”, “navidad” o
              “fotos”) o quita los filtros.
            </p>

            <button
              type="button"
              onClick={clearAll}
              className="btn-gradient-animated mt-6 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25"
            >
              Ver todas las plantillas
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */

function Chip({
  label,
  count,
  active,
  disabled,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-35 ${
        active
          ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.18)]"
          : "border-white/10 bg-white/[0.04] text-slate-200 hover:border-white/25 hover:bg-white/[0.08]"
      }`}
    >
      {label}
      <span
        className={`rounded-full px-1.5 text-xs ${
          active ? "bg-cyan-400/25 text-cyan-100" : "bg-white/10 text-slate-300"
        }`}
      >
        {count}
      </span>
    </button>
  );
}

/* ---------------------------------------------------------------- */

function getPages(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages: (number | "…")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("…");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push("…");

  pages.push(total);
  return pages;
}

function Pagination({
  current,
  total,
  onChange,
}: {
  current: number;
  total: number;
  onChange: (page: number) => void;
}) {
  if (total <= 1) return null;

  const arrow =
    "flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-slate-200 transition hover:border-cyan-400/50 hover:bg-white/10 hover:text-cyan-200 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-white/10 disabled:hover:bg-white/[0.05] disabled:hover:text-slate-200";

  return (
    <nav
      aria-label="Paginación de plantillas"
      className="mt-12 flex items-center justify-center gap-2"
    >
      <button
        type="button"
        onClick={() => onChange(current - 1)}
        disabled={current === 1}
        aria-label="Página anterior"
        className={arrow}
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      {/* Móvil: solo "2 / 4" para no desbordar */}
      <span className="px-3 text-sm text-slate-300 sm:hidden">
        <strong className="text-white">{current}</strong> / {total}
      </span>

      <div className="hidden items-center gap-2 sm:flex">
        {getPages(current, total).map((p, i) =>
          p === "…" ? (
            <span key={`dots-${i}`} className="px-1 text-slate-500">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onChange(p)}
              aria-label={`Página ${p}`}
              aria-current={p === current ? "page" : undefined}
              className={`h-11 min-w-11 rounded-full border px-3 text-sm font-medium transition ${
                p === current
                  ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.18)]"
                  : "border-white/10 bg-white/[0.04] text-slate-200 hover:border-white/25 hover:bg-white/[0.08]"
              }`}
            >
              {p}
            </button>
          )
        )}
      </div>

      <button
        type="button"
        onClick={() => onChange(current + 1)}
        disabled={current === total}
        aria-label="Página siguiente"
        className={arrow}
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </nav>
  );
}