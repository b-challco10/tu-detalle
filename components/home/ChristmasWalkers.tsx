import type { CSSProperties } from "react";
import s from "./ChristmasWalkers.module.css";

/* ------------------------------------------------------------------ */
/*  Paleta (cada letra de un sprite es un color)                       */
/* ------------------------------------------------------------------ */

const PALETTE: Record<string, string> = {
  K: "#2b1b24", // contorno
  B: "#2b1b24", // negro (cinturón, botas)
  R: "#e53935", // rojo
  r: "#b71c1c", // rojo oscuro (sombras)
  W: "#ffffff", // blanco
  w: "#d9dde3", // blanco sombreado / barba
  S: "#fbc9a0", // piel
  s: "#e8a77c", // piel sombreada
  P: "#f48fb1", // mejillas
  Y: "#ffb300", // dorado (hebilla, pompón)
  O: "#fb8c00", // zanahoria
  G: "#43a047", // verde gorro elfo
  g: "#2e7d32", // verde ropa elfo
  b: "#8d5a2b", // zapatos marrón
  L: "#7cb342", // verde Grinch
  l: "#4e8a1f", // verde Grinch oscuro
  E: "#fff176", // ojos Grinch
  N: "#b5651d", // marrón reno
  n: "#7a4115", // marrón oscuro reno
  T: "#d9a066", // panza reno
  t: "#7a4b22", // ramitas del muñeco
};

/* ------------------------------------------------------------------ */
/*  Sprites: 20 filas de alto. "." = transparente                      */
/*  Los personajes con 2 cuadros alternan piernas al caminar           */
/* ------------------------------------------------------------------ */

type Sprite = { w: number; frames: string[][] };

/* ---------- Santa con saco (mira a la derecha) ---------- */

const SANTA_BODY = [
  "..........KKKKKK....",
  "........KKRRRRRRK...",
  "......KKRRRRRRRRRK..",
  "....KKRRRRRrRRRRRRK.",
  "...KWWKWWWWWWWWWWWK.",
  ".KKKKKKK.KSSSSSSSSK.",
  "KRRRRRRRRKSSSSKSSSK.",
  "KRRRrRRRRKwwwwKwwwK.",
  "KRRRRRRRRKwwwwwwwwK.",
  "KRRrRRRRRKRRWWWWRRK.",
  "KRRRRRRRRKRRRRRRRRKK",
  "KRRRRRrRRKRRRRRRRRSS",
  "KRRRRRRRRKRRRRRRRRKK",
  ".KRRRRRRRKBBBYYBBBK.",
  "..KKKKKKKKRRRRRRRRK.",
  "..........WWWWWWWWK.",
  "..........RRRRRRRRK.",
];

const SANTA: Sprite = {
  w: 20,
  frames: [
    [
      ...SANTA_BODY,
      ".........RRRR..RRRRK",
      "........KKKKK...KKKK",
      "........KKKKK...KKKK",
    ],
    [
      ...SANTA_BODY,
      "...........RRRRRRRK.",
      "...........KKKKKKKK.",
      "...........KKKKKKKK.",
    ],
  ],
};

/* ---------- Elfo ---------- */

const ELF_BODY = [
  "....KKKKK.......",
  "...KGGGGGK......",
  "..KGGGGGGGK.....",
  ".KYKGGGGGGGK....",
  ".KKKRRRRRRRRK...",
  "...KKSSSSSSSSK..",
  "...KSSSSSKSSSSK.",
  "...KSSSSSSSSSSK.",
  "....KSSPSSPSSK..",
  ".....KKSSSSSKK..",
  "....KKgggggKK...",
  "...KgggRRRRggK..",
  "..KSKggggggggK..",
  "...KKRRRRRRRRKK.",
  "...KggggggggggK.",
  "....KggggggggK..",
  ".....KRRRRRRK...",
];

const ELF: Sprite = {
  w: 16,
  frames: [
    [
      ...ELF_BODY,
      "....KRRRK.KRRRK.",
      "...KbbbbK..KbbbK",
      "...KKKKK...KKKK.",
    ],
    [
      ...ELF_BODY,
      ".....KRRRRRRK...",
      ".....KbbbbbbK...",
      ".....KKKKKKKK...",
    ],
  ],
};

/* ---------- Grinch con gorro ---------- */

const GRINCH_BODY = [
  "......KKKKKK......",
  ".....KRRRRRRK.....",
  "....KRRRRRRRRK....",
  "..KWKRRRRRRRRRK...",
  "..KKKWWWWWWWWWWK..",
  "...KLLllLLLllLK...",
  "...KLEERLLEERLK...",
  "...KLLLLLLLLLLK...",
  "...KLKKKKKKKKLK...",
  "....KKLLLLLLKK....",
  "...KRRRRWWRRRRK...",
  ".KKRRRRRRRRRRRRKK.",
  ".KLKRRRRRRRRRRKLK.",
  ".KKKWWWWWWWWWWKKK.",
  "...KRRRRRRRRRRK...",
  "...KRRrRRRRrRRK...",
  "...KKWWWWWWWWKK...",
];

const GRINCH: Sprite = {
  w: 18,
  frames: [
    [
      ...GRINCH_BODY,
      "....KLLK..KLLK....",
      "..KllllK..KllllK..",
      "..KKKKKK..KKKKKK..",
    ],
    [
      ...GRINCH_BODY,
      ".....KLLLLLLK.....",
      ".....KllllllK.....",
      ".....KKKKKKKK.....",
    ],
  ],
};

/* ---------- Muñeco de nieve con gorro de Santa ---------- */

const SNOWMAN: Sprite = {
  w: 18,
  frames: [
    [
      "........KWWK......",
      ".......KKRRKK.....",
      "......KRRRRRRK....",
      ".....KRRRRrRRRK...",
      "....KWWWWWWWWWWK..",
      "...KWWWWWWWWWWK...",
      "...KWWWWWKWWKWK...",
      "...KWWWWWWWWWWKOOO",
      "....KKWWWWWWKK....",
      "...KRRRRRRRRRRK...",
      "tt.KWWWWWWWWWWK.tt",
      ".tKKWWWWWWWWWWKKt.",
      "..KWWWWWWKWWWWWK..",
      "..KWWWWWWWWWWwwK..",
      ".KWWWWWWWWWWWWWWK.",
      ".KWWWWWWWKWWWWwK..",
      ".KWWWWWWWWWWWWwwK.",
      ".KWWWWWWWWWWWWwwK.",
      "..KWWWWWWWWWWwwK..",
      "...KKKKKKKKKKKK...",
    ],
  ],
};

/* ---------- Reno Rodolfo (mira a la derecha, 24 columnas) ---------- */

const REINDEER_BODY = [
  "..............K...K.....",
  "..............KK.KK.....",
  "...............KKK......",
  "..............KNNNNK....",
  "..............KNNNNNNK..",
  "..............KNNKNNNNKK",
  "..............KNNNNNNRRK",
  "...............KNNNNNKK.",
  "...K..........KNNK......",
  "..KK.KKKKKKKKKKNNK......",
  "..KNKNNNNNNNNNNNNK......",
  "..KNNNNNNNNNNNNNNK......",
  "...KNNNNNNNNNNNNK.......",
  "...KNTTTTTTTTTTNK.......",
  "...KKNNNNNNNNNNKK.......",
];

const REINDEER: Sprite = {
  w: 24,
  frames: [
    [
      ...REINDEER_BODY,
      "..KNNK.........KNNK.....",
      ".KNNK...........KNNK....",
      "KNNK.............KNNK...",
      "KNNK.............KNNK...",
      "KKKK.............KKKK...",
    ],
    [
      ...REINDEER_BODY,
      "....KNNK.......KNNK.....",
      "....KNNK.......KNNK.....",
      "....KNNK.......KNNK.....",
      "....KNNK.......KNNK.....",
      "....KKKK.......KKKK.....",
    ],
  ],
};

/* ------------------------------------------------------------------ */
/*  Render de un sprite: junta pixeles contiguos del mismo color       */
/* ------------------------------------------------------------------ */

function Frame({ rows, cls }: { rows: string[]; cls?: string }) {
  const rects: { x: number; y: number; w: number; c: string }[] = [];

  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === "." || !PALETTE[ch]) {
        x++;
        continue;
      }
      let end = x;
      while (end + 1 < row.length && row[end + 1] === ch) end++;
      rects.push({ x, y, w: end - x + 1, c: PALETTE[ch] });
      x = end + 1;
    }
  });

  return (
    <g className={cls}>
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />
      ))}
    </g>
  );
}

function PixelSprite({ sprite }: { sprite: Sprite }) {
  const h = sprite.frames[0].length;
  const animated = sprite.frames.length > 1;
  return (
    <svg viewBox={`0 0 ${sprite.w} ${h}`} aria-hidden="true">
      {sprite.frames.map((rows, i) => (
        <Frame key={i} rows={rows} cls={animated ? (i === 0 ? s.frameA : s.frameB) : undefined} />
      ))}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Nieve en pixeles (posiciones "aleatorias" pero deterministas,      */
/*  así no hay diferencias entre servidor y navegador)                 */
/* ------------------------------------------------------------------ */

function makeFlakes(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const r = (n: number) => {
      const v = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
    const dur = 5 + r(3) * 6; // 5–11 s en caer
    return {
      x: `${(r(1) * 98).toFixed(1)}%`,
      y: `${Math.round(r(2) * 80)}%`, // posición fija si no hay animaciones
      dur: `${dur.toFixed(1)}s`,
      delay: `${(-r(4) * dur).toFixed(1)}s`,
      sway: `${Math.round(r(5) * 4 - 2) || 1}`, // -2..2 pixeles
      swayDur: `${(1.2 + r(6) * 1.6).toFixed(1)}s`,
      big: r(7) > 0.72, // copo en forma de cruz
      tint: r(8) > 0.6,
    };
  });
}

/* ------------------------------------------------------------------ */
/*  Configuración de cada personaje                                    */
/* ------------------------------------------------------------------ */

export type WalkerId = "santa" | "reindeer" | "snowman" | "elf" | "grinch";

type WalkerConfig = {
  sprite: Sprite;
  dur: number; // segundos para cruzar la pantalla
  delay: number; // negativo: así ya están repartidos al cargar
  dir: "ltr" | "rtl";
  pos: string; // posición fija si el usuario reduce animaciones
  step: number; // segundos por paso (cambio de cuadro)
  hop?: boolean; // el muñeco de nieve salta en vez de caminar
  hideOnMobile?: boolean;
};

const WALKERS: Record<WalkerId, WalkerConfig> = {
  elf: { sprite: ELF, dur: 24, delay: -3, dir: "ltr", pos: "8%", step: 0.25, hideOnMobile: true },
  reindeer: { sprite: REINDEER, dur: 34, delay: -18, dir: "ltr", pos: "40%", step: 0.3 },
  santa: { sprite: SANTA, dur: 34, delay: -14, dir: "ltr", pos: "26%", step: 0.3 },
  snowman: { sprite: SNOWMAN, dur: 42, delay: -30, dir: "ltr", pos: "62%", step: 0.35, hop: true, hideOnMobile: true },
  grinch: { sprite: GRINCH, dur: 30, delay: -9, dir: "rtl", pos: "80%", step: 0.3 },
};

const DEFAULT_ORDER: WalkerId[] = ["elf", "reindeer", "santa", "snowman", "grinch"];

/* ------------------------------------------------------------------ */
/*  Componente                                                         */
/* ------------------------------------------------------------------ */

type Props = {
  /** Qué personajes mostrar. Por defecto, todos. */
  characters?: WalkerId[];
  /** Multiplicador de velocidad (1 = normal, 2 = el doble de rápido). */
  speed?: number;
  /** Muestra el suelo de nieve. */
  ground?: boolean;
  /** Cantidad de copos de nieve cayendo (0 = sin nieve). */
  snow?: number;
  className?: string;
};

export default function ChristmasWalkers({
  characters = DEFAULT_ORDER,
  speed = 1,
  ground = true,
  snow = 30,
  className = "",
}: Props) {
  const flakes = makeFlakes(snow);

  return (
    <div className={`${s.strip} ${className}`} aria-hidden="true">
      {snow > 0 && (
        <div className={s.snow}>
          {flakes.map((f, i) => {
            const style = {
              "--x": f.x,
              "--y": f.y,
              "--fd": f.dur,
              "--fdelay": f.delay,
              "--sway": `calc(var(--px) * ${f.sway})`,
              "--sd": f.swayDur,
            } as CSSProperties;
            return (
              <span
                key={i}
                className={`${s.flake} ${f.big ? s.big : ""} ${f.tint ? s.tint : ""}`}
                style={style}
              />
            );
          })}
        </div>
      )}

      {ground && <div className={s.ground} />}

      {characters.map((id) => {
        const w = WALKERS[id];
        const style = {
          "--dur": `${w.dur / speed}s`,
          "--delay": `${w.delay / speed}s`,
          "--step": `${w.step / speed}s`,
          "--pos": w.pos,
        } as CSSProperties;

        return (
          <div
            key={id}
            className={`${s.walker} ${w.dir === "rtl" ? s.rtl : s.ltr} ${w.hideOnMobile ? s.hideMobile : ""}`}
            style={style}
          >
            <div className={`${s.bob} ${w.hop ? s.hop : ""}`}>
              <PixelSprite sprite={w.sprite} />
            </div>
          </div>
        );
      })}
    </div>
  );
}