import { Maximize2, X } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import rough from "roughjs";
import { useThemeStore } from "@/stores/theme-store.ts";

export type SketchTone = "blue" | "teal" | "green" | "amber" | "violet" | "neutral";

export type SketchPalette = {
  ink: string;
  muted: string;
  surface: string;
  tones: Record<SketchTone, { stroke: string; fill: string; text: string }>;
};

function getSketchPalette(isDark: boolean): SketchPalette {
  if (isDark) {
    return {
      ink: "#e6edf3",
      muted: "#9ca7b4",
      surface: "#0d1117",
      tones: {
        blue: { stroke: "#58a6ff", fill: "#14294a", text: "#c9e2ff" },
        teal: { stroke: "#56d4dd", fill: "#0e3139", text: "#bdf4f8" },
        green: { stroke: "#3fb950", fill: "#13311e", text: "#b8f5c4" },
        amber: { stroke: "#e3b341", fill: "#382a0e", text: "#fbe29c" },
        violet: { stroke: "#bc8cff", fill: "#281c42", text: "#e2d0ff" },
        neutral: { stroke: "#7d8590", fill: "#1c2128", text: "#e6edf3" },
      },
    };
  }
  return {
    ink: "#1f2328",
    muted: "#59636e",
    surface: "#ffffff",
    tones: {
      blue: { stroke: "#1946fe", fill: "#dbe8ff", text: "#0e299e" },
      teal: { stroke: "#0a8fa8", fill: "#d7f4fa", text: "#085766" },
      green: { stroke: "#1a7f37", fill: "#dafbe1", text: "#115826" },
      amber: { stroke: "#b87a00", fill: "#fff2cc", text: "#734b00" },
      violet: { stroke: "#7c3aed", fill: "#ede9fe", text: "#4c1d95" },
      neutral: { stroke: "#4b5563", fill: "#f3f6f9", text: "#1f2328" },
    },
  };
}

export type DiagramShape =
  | {
      kind: "box";
      x: number;
      y: number;
      w: number;
      h: number;
      tone?: SketchTone;
      fillStyle?: "hachure" | "solid" | "cross-hatch";
      title: string;
      subtitle?: string;
      badge?: string;
      seed?: number;
    }
  | {
      kind: "group";
      x: number;
      y: number;
      w: number;
      h: number;
      tone?: SketchTone;
      label: string;
      seed?: number;
    }
  | {
      kind: "database";
      x: number;
      y: number;
      w: number;
      h: number;
      tone?: SketchTone;
      title: string;
      subtitle?: string;
      seed?: number;
    }
  | {
      kind: "arrow";
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      tone?: SketchTone;
      dashed?: boolean;
      label?: string;
      labelDx?: number;
      labelDy?: number;
      seed?: number;
    };

function drawArrowHead(
  rc: ReturnType<typeof rough.svg>,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  stroke: string,
  seed: number,
) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const headLen = 11;
  const spread = Math.PI / 7;
  const ax = x2 - headLen * Math.cos(angle - spread);
  const ay = y2 - headLen * Math.sin(angle - spread);
  const bx = x2 - headLen * Math.cos(angle + spread);
  const by = y2 - headLen * Math.sin(angle + spread);

  const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
  g.appendChild(rc.line(x2, y2, ax, ay, { stroke, strokeWidth: 2, roughness: 0.9, seed }));
  g.appendChild(rc.line(x2, y2, bx, by, { stroke, strokeWidth: 2, roughness: 0.9, seed: seed + 1 }));
  return g;
}

function RoughSvg({
  width,
  height,
  shapes,
  isDark,
}: {
  width: number;
  height: number;
  shapes: DiagramShape[];
  isDark: boolean;
}) {
  const roughLayerRef = useRef<SVGGElement>(null);
  const palette = getSketchPalette(isDark);

  useEffect(() => {
    const layer = roughLayerRef.current;
    if (!layer) return;
    while (layer.firstChild) layer.removeChild(layer.firstChild);

    const svgEl = layer.ownerSVGElement;
    if (!svgEl) return;
    const rc = rough.svg(svgEl);

    shapes.forEach((shape, idx) => {
      const seed = shape.seed ?? (idx + 1) * 37;

      if (shape.kind === "group") {
        const tone = palette.tones[shape.tone ?? "neutral"];
        layer.appendChild(
          rc.rectangle(shape.x, shape.y, shape.w, shape.h, {
            stroke: tone.stroke,
            strokeWidth: 1.5,
            strokeLineDash: [7, 6],
            roughness: 1.1,
            seed,
          }),
        );
      } else if (shape.kind === "box") {
        const tone = palette.tones[shape.tone ?? "blue"];
        layer.appendChild(
          rc.rectangle(shape.x, shape.y, shape.w, shape.h, {
            stroke: tone.stroke,
            strokeWidth: 2,
            fill: tone.fill,
            fillStyle: shape.fillStyle ?? "hachure",
            hachureGap: 7,
            fillWeight: 1.2,
            roughness: 1.25,
            seed,
          }),
        );
      } else if (shape.kind === "database") {
        const tone = palette.tones[shape.tone ?? "neutral"];
        const ry = 12;
        layer.appendChild(
          rc.rectangle(shape.x, shape.y + ry, shape.w, shape.h - ry * 2, {
            stroke: "none",
            fill: tone.fill,
            fillStyle: "solid",
            roughness: 0.8,
            seed,
          }),
        );
        layer.appendChild(
          rc.line(shape.x, shape.y + ry, shape.x, shape.y + shape.h - ry, {
            stroke: tone.stroke,
            strokeWidth: 2,
            roughness: 1,
            seed: seed + 1,
          }),
        );
        layer.appendChild(
          rc.line(
            shape.x + shape.w,
            shape.y + ry,
            shape.x + shape.w,
            shape.y + shape.h - ry,
            { stroke: tone.stroke, strokeWidth: 2, roughness: 1, seed: seed + 2 },
          ),
        );
        layer.appendChild(
          rc.ellipse(shape.x + shape.w / 2, shape.y + shape.h - ry, shape.w, ry * 2, {
            stroke: tone.stroke,
            strokeWidth: 2,
            fill: tone.fill,
            fillStyle: "hachure",
            hachureGap: 6,
            roughness: 1.1,
            seed: seed + 3,
          }),
        );
        layer.appendChild(
          rc.ellipse(shape.x + shape.w / 2, shape.y + ry, shape.w, ry * 2, {
            stroke: tone.stroke,
            strokeWidth: 2,
            fill: tone.fill,
            fillStyle: "solid",
            roughness: 1.1,
            seed: seed + 4,
          }),
        );
      } else if (shape.kind === "arrow") {
        const tone = palette.tones[shape.tone ?? "neutral"];
        layer.appendChild(
          rc.line(shape.x1, shape.y1, shape.x2, shape.y2, {
            stroke: tone.stroke,
            strokeWidth: 2,
            strokeLineDash: shape.dashed ? [6, 5] : undefined,
            roughness: 1.1,
            seed,
          }),
        );
        layer.appendChild(
          drawArrowHead(rc, shape.x1, shape.y1, shape.x2, shape.y2, tone.stroke, seed + 10),
        );
      }
    });
  }, [shapes, isDark, palette]);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full select-none"
      role="img"
    >
      <g ref={roughLayerRef} />

      {/* Camada tipográfica estilo Excalidraw (Excalifont) */}
      <g className="font-sketch">
        {shapes.map((shape, idx) => {
          if (shape.kind === "group") {
            const tone = palette.tones[shape.tone ?? "neutral"];
            return (
              <text
                key={idx}
                x={shape.x + 12}
                y={shape.y + 20}
                fill={tone.text}
                fontSize={13}
                fontWeight={700}
              >
                {shape.label}
              </text>
            );
          }

          if (shape.kind === "box") {
            const tone = palette.tones[shape.tone ?? "blue"];
            const cx = shape.x + shape.w / 2;
            const cy = shape.y + shape.h / 2;
            const lines = shape.subtitle ? shape.subtitle.split("\n") : [];

            return (
              <g key={idx}>
                {shape.badge && (
                  <g>
                    <rect
                      x={shape.x + 8}
                      y={shape.y - 11}
                      width={Math.max(44, shape.badge.length * 7.5 + 14)}
                      height={20}
                      rx={10}
                      fill={tone.stroke}
                    />
                    <text
                      x={shape.x + 8 + Math.max(44, shape.badge.length * 7.5 + 14) / 2}
                      y={shape.y + 3}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize={11}
                      fontWeight={700}
                      className="font-sans"
                    >
                      {shape.badge}
                    </text>
                  </g>
                )}
                <text
                  x={cx}
                  y={lines.length > 0 ? cy - (lines.length * 7) : cy + 5}
                  textAnchor="middle"
                  fill={tone.text}
                  fontSize={15}
                  fontWeight={700}
                >
                  {shape.title}
                </text>
                {lines.map((line, lineIdx) => (
                  <text
                    key={lineIdx}
                    x={cx}
                    y={cy + 14 + lineIdx * 15 - (lines.length > 1 ? 5 : 0)}
                    textAnchor="middle"
                    fill={palette.muted}
                    fontSize={12}
                  >
                    {line}
                  </text>
                ))}
              </g>
            );
          }

          if (shape.kind === "database") {
            const tone = palette.tones[shape.tone ?? "neutral"];
            const cx = shape.x + shape.w / 2;
            const cy = shape.y + shape.h / 2 + 6;
            return (
              <g key={idx}>
                <text
                  x={cx}
                  y={shape.subtitle ? cy - 4 : cy + 4}
                  textAnchor="middle"
                  fill={tone.text}
                  fontSize={14}
                  fontWeight={700}
                >
                  {shape.title}
                </text>
                {shape.subtitle && (
                  <text
                    x={cx}
                    y={cy + 13}
                    textAnchor="middle"
                    fill={palette.muted}
                    fontSize={11.5}
                  >
                    {shape.subtitle}
                  </text>
                )}
              </g>
            );
          }

          if (shape.kind === "arrow" && shape.label) {
            const mx = (shape.x1 + shape.x2) / 2 + (shape.labelDx ?? 0);
            const my = (shape.y1 + shape.y2) / 2 + (shape.labelDy ?? -9);
            const tone = palette.tones[shape.tone ?? "neutral"];
            const labelLines = shape.label.split("\n");
            const maxChars = Math.max(...labelLines.map((l) => l.length));
            const pillW = maxChars * 6.8 + 14;
            const pillH = labelLines.length * 14 + 6;

            return (
              <g key={idx}>
                <rect
                  x={mx - pillW / 2}
                  y={my - pillH / 2 - 2}
                  width={pillW}
                  height={pillH}
                  rx={6}
                  fill={palette.surface}
                  fillOpacity={0.92}
                />
                {labelLines.map((line, i) => (
                  <text
                    key={i}
                    x={mx}
                    y={my - ((labelLines.length - 1) * 7) + i * 14 + 3}
                    textAnchor="middle"
                    fill={tone.text}
                    fontSize={12}
                    fontWeight={600}
                  >
                    {line}
                  </text>
                ))}
              </g>
            );
          }

          return null;
        })}
      </g>
    </svg>
  );
}

export function DiagramFrame({
  title,
  caption,
  width,
  height,
  shapes,
  footer,
}: {
  title: string;
  caption?: string;
  width: number;
  height: number;
  shapes: DiagramShape[];
  footer?: ReactNode;
}) {
  const theme = useThemeStore((s) => s.theme);
  const isDark = theme === "dark";
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <figure className="my-7 overflow-hidden rounded-2xl border border-border bg-section shadow-xs">
        <div className="flex items-center justify-between gap-2 border-b border-line-divider bg-sunken/75 px-4 py-2.5">
          <div className="min-w-0">
            <figcaption className="truncate text-xs font-semibold tracking-tight text-foreground">
              {title}
            </figcaption>
            {caption && (
              <p className="truncate text-[11px] text-muted-foreground">{caption}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label={`Ampliar diagrama: ${title}`}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium text-muted-foreground transition hover:border-line-hover hover:text-foreground"
          >
            <Maximize2 className="size-3" />
            <span className="hidden sm:inline">Ampliar</span>
          </button>
        </div>

        <div className="docs-diagram-bg overflow-x-auto p-4 sm:p-6">
          <div className="mx-auto min-w-[620px]">
            <RoughSvg width={width} height={height} shapes={shapes} isDark={isDark} />
          </div>
        </div>

        {footer && (
          <div className="border-t border-line-divider bg-sunken/50 px-4 py-2 text-[11px] text-muted-foreground">
            {footer}
          </div>
        )}
      </figure>

      {expanded && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setExpanded(false)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-border bg-section shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border bg-sunken px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-foreground">{title}</p>
                {caption && <p className="text-xs text-muted-foreground">{caption}</p>}
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Fechar ampliação"
                className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="docs-diagram-bg flex-1 overflow-auto p-6">
              <RoughSvg width={width} height={height} shapes={shapes} isDark={isDark} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
