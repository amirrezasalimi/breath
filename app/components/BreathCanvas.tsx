import { useEffect, useMemo, useRef } from "react";

type Props = {
  progress01: number; // 0..1 across current phase
  phase: "inhale" | "hold" | "exhale" | "rest";
  size?: number; // px
  reducedMotion?: boolean;
  holdSecondsTotal?: number; // when in "hold", total seconds for this phase
  phaseRemainingSec?: number; // live remaining seconds for current phase, to show inside circle
};

export default function BreathCanvas({
  progress01,
  phase,
  size = 320,
  reducedMotion,
  holdSecondsTotal,
  phaseRemainingSec,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;

  // Smooth state across phase changes using time-based damping
  const smooth = useRef({
    lastT: 0,
    radius: 0,
    scale: 1,
    color: "",
  });

  // Read themed colors with graceful fallbacks
  const colors = useMemo(() => {
    if (typeof window !== "undefined") {
      const cs = getComputedStyle(document.documentElement);
      const read = (name: string, fallback: string) =>
        cs.getPropertyValue(name)?.trim() || fallback;
      return {
        bg: "transparent",
        ringInhale: read("--ring-inhale", "hsl(265 80% 64%)"),
        ringHold: read("--ring-hold", "hsl(275 55% 60%)"),
        ringExhale: read("--ring-exhale", "hsl(300 70% 66%)"),
        ringRest: read("--ring-rest", "hsl(245 70% 70%)"),
        track: read("--ring-track", "hsl(265 24% 70% / 0.35)"),
      };
    }
    return {
      bg: "transparent",
      ringInhale: "hsl(265 80% 64%)",
      ringHold: "hsl(275 55% 60%)",
      ringExhale: "hsl(300 70% 66%)",
      ringRest: "hsl(245 70% 70%)",
      track: "hsl(265 24% 70% / 0.35)",
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const w = size * dpr;
    const h = size * dpr;
    canvas.width = w;
    canvas.height = h;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear
    ctx.clearRect(0, 0, w, h);

    // Resolve high-contrast text color against the inner gradient for readability
    const docCS = getComputedStyle(document.documentElement);
    const fgRaw = docCS.getPropertyValue("--color-fg")?.trim(); // e.g. "262 24% 14%"
    const toHsl = (triple: string, alpha = 1) =>
      `hsl(${triple}${triple.includes("/") ? "" : ""} / ${alpha})`;
    // Prefer solid high-contrast color for canvas text (avoid inheriting "currentColor" which may clash)
    const textColor = fgRaw ? toHsl(fgRaw, 0.98) : "#1c1c1c";

    const cx = w / 2;
    const cy = h / 2;
    const baseR = (w / 2) * 0.68;
    const lineW = Math.max(6 * dpr, w * 0.02);

    // Helpers
    const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
    const p = phase === "hold" ? 0 : clamp01(progress01 ?? 0); // freeze progress during hold
    const easeInOut = (t: number) => 0.5 * (1 - Math.cos(Math.PI * t));

    // Target color by phase
    const targetColor =
      phase === "inhale"
        ? colors.ringInhale
        : phase === "hold"
          ? colors.ringHold
          : phase === "exhale"
            ? colors.ringExhale
            : colors.ringRest;

    // Target radius by phase (pre-smoothing)
    const amp = baseR * 0.16;
    const targetRadius = (() => {
      if (reducedMotion) return baseR;
      if (phase === "inhale") return baseR - amp + amp * easeInOut(p);
      if (phase === "exhale") return baseR + amp - amp * easeInOut(p);
      const micro = Math.sin(p * Math.PI * 2) * (amp * 0.05);
      return baseR + (reducedMotion ? 0 : micro);
    })();

    // Target scale by phase (pre-smoothing)
    // Remove global scale breathing; exhale should visually collapse toward center via radius/arc only.
    const targetScale = 1;

    // Time-based exponential smoothing to eliminate jumps across phase changes
    const now = performance.now();
    if (smooth.current.lastT === 0) {
      smooth.current.lastT = now;
      smooth.current.radius = targetRadius;
      smooth.current.scale = targetScale;
      smooth.current.color = targetColor;
    }
    const dt = Math.max(0, now - smooth.current.lastT) / 1000; // seconds
    smooth.current.lastT = now;

    // Damping factors (larger -> faster catch-up)
    const kRadius = reducedMotion ? 20 : 10; // per-second
    const kScale = reducedMotion ? 20 : 8; // per-second
    const alphaR = 1 - Math.exp(-kRadius * dt);
    const alphaS = 1 - Math.exp(-kScale * dt);

    // Interpolate color in OKLCH-like fashion (simple HSL lerp fallback)
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const parseHsl = (hsl: string) => {
      // expects "hsl(h s% l% ...)" optionally with / alpha
      const m = hsl.match(
        /hsl\((\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%(?:\s*\/\s*([^\)]+))?\)/i
      );
      if (!m) return { h: 0, s: 0, l: 0, a: 1 };
      return {
        h: parseFloat(m[1]),
        s: parseFloat(m[2]),
        l: parseFloat(m[3]),
        a: m[4] ? parseFloat(m[4]) : 1,
      };
    };
    const formatHsl = (c: { h: number; s: number; l: number; a: number }) => {
      const a = Math.max(0, Math.min(1, c.a));
      return `hsl(${c.h.toFixed(1)} ${c.s.toFixed(1)}% ${c.l.toFixed(1)}% / ${a.toFixed(3)})`;
    };

    const from = parseHsl(smooth.current.color || targetColor);
    const to = parseHsl(targetColor);
    // handle hue wrap-around
    let dh = to.h - from.h;
    if (dh > 180) dh -= 360;
    if (dh < -180) dh += 360;

    const mixed = {
      h: from.h + dh * alphaS,
      s: lerp(from.s, to.s, alphaS),
      l: lerp(from.l, to.l, alphaS),
      a: lerp(from.a, to.a, alphaS),
    };

    smooth.current.color = formatHsl(mixed);
    smooth.current.radius =
      smooth.current.radius + (targetRadius - smooth.current.radius) * alphaR;
    smooth.current.scale =
      smooth.current.scale + (targetScale - smooth.current.scale) * alphaS;

    // Apply scale transform around center
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(smooth.current.scale, smooth.current.scale);
    ctx.translate(-cx, -cy);

    // Soft track ring with gradient stroke
    const gradTrack = ctx.createLinearGradient(
      cx - baseR,
      cy - baseR,
      cx + baseR,
      cy + baseR
    );
    gradTrack.addColorStop(0, colors.track);
    gradTrack.addColorStop(1, colors.track);
    ctx.beginPath();
    ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
    ctx.strokeStyle = gradTrack;
    ctx.lineWidth = lineW;
    ctx.lineCap = "round";
    ctx.stroke();

    // Active arc with glow
    ctx.save();
    ctx.shadowColor = smooth.current.color;
    ctx.shadowBlur = 18 * dpr;
    const start = -Math.PI / 2;
    // During hold, do not progress the active arc; show a static arc (0 length) and overlay a countdown instead
    const end = phase === "hold" ? start : start + p * Math.PI * 2;
    ctx.beginPath();
    if (phase === "hold") {
      // draw a subtle static marker at the top
      ctx.arc(cx, cy, baseR, start, start + 0.001);
    } else {
      ctx.arc(cx, cy, baseR, start, end);
    }
    ctx.strokeStyle = smooth.current.color;
    ctx.lineWidth = lineW;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();

    // Breathing inner disc with radial gradient and alpha
    // Exhale should feel like collapsing toward the center: shrink fill radius and boost inner opacity near core.
    const br = smooth.current.radius;
    const innerGrad = ctx.createRadialGradient(cx, cy, br * 0.2, cx, cy, br);

    // Safely derive alpha-adjusted colors without chaining slashes
    const tint = (color: string, alpha: number) => {
      const m = color.match(
        /hsl\((\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%(?:\s*\/\s*([^\)]+))?\)/i
      );
      if (!m) return color;
      const h = parseFloat(m[1]);
      const s = parseFloat(m[2]);
      const l = parseFloat(m[3]);
      const a = Math.max(0, Math.min(1, alpha));
      return `hsl(${h} ${s}% ${l}% / ${a})`;
    };

    innerGrad.addColorStop(0, tint(smooth.current.color, 0.22));
    innerGrad.addColorStop(1, tint(smooth.current.color, 0.0));

    ctx.beginPath();
    ctx.arc(cx, cy, br, 0, Math.PI * 2);
    ctx.fillStyle = innerGrad;
    ctx.fill();

    // Tick markers at 12 points to improve UX pacing (subtle)
    const ticks = 12;
    const tickR = baseR + lineW * 0.75;
    ctx.save();
    ctx.strokeStyle = colors.track;
    ctx.lineWidth = Math.max(1 * dpr, lineW * 0.25);
    for (let i = 0; i < ticks; i++) {
      const a = (i / ticks) * Math.PI * 2 - Math.PI / 2;
      const x1 = cx + Math.cos(a) * (tickR - lineW * 0.75);
      const y1 = cy + Math.sin(a) * (tickR - lineW * 0.75);
      const x2 = cx + Math.cos(a) * (tickR - lineW * 0.35);
      const y2 = cy + Math.sin(a) * (tickR - lineW * 0.35);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();

    // Clean up any shadow state for subsequent draws
    ctx.shadowBlur = 0;
    ctx.shadowColor = "transparent";

    // Phase cue bubble on arc end
    const endX = cx + Math.cos(end) * baseR;
    const endY = cy + Math.sin(end) * baseR;
    const cueR = Math.max(6 * dpr, lineW * 0.45);
    ctx.beginPath();
    ctx.arc(endX, endY, cueR, 0, Math.PI * 2);
    ctx.fillStyle = smooth.current.color;
    ctx.globalAlpha = 0.9;
    ctx.fill();
    ctx.globalAlpha = 1;

    // PHASE LABEL AND TIMER INSIDE THE CIRCLE
    // Draw current phase and remaining time inside the breathing circle, centered
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Compute readable font sizes based on canvas size
    const titlePx = Math.max(14, size * 0.11);
    const timePx = Math.max(12, size * 0.16);

    // Phase label (capitalize)
    const phaseLabel = phase.charAt(0).toUpperCase() + phase.slice(1);
    // Force high-contrast white for big text inside the canvas
    ctx.fillStyle = "#ffffff";
    // Fallback to theme font
    const fontFamily =
      (typeof window !== "undefined" &&
        getComputedStyle(document.documentElement).getPropertyValue(
          "--font-sans"
        )) ||
      "Inter, system-ui, sans-serif";

    // Place text slightly above center for label, and big timer at center
    ctx.globalAlpha = 0.85;
    ctx.font = `600 ${titlePx}px ${fontFamily}`;
    ctx.fillText(phaseLabel, cx, cy - timePx * 0.9);

    // Timer value: during hold show countdown; otherwise show remaining seconds of current phase if provided
    const remaining =
      phase === "hold" &&
      typeof holdSecondsTotal === "number" &&
      holdSecondsTotal > 0
        ? Math.max(
            0,
            Math.ceil(
              (1 - Math.max(0, Math.min(1, progress01 ?? 0))) * holdSecondsTotal
            )
          )
        : typeof phaseRemainingSec === "number"
          ? Math.max(0, Math.ceil(phaseRemainingSec))
          : undefined;

    if (typeof remaining === "number") {
      ctx.globalAlpha = 0.95;
      ctx.font = `700 ${timePx}px ${fontFamily}`;
      ctx.fillText(String(remaining), cx, cy + 2);
    }
    ctx.restore();

    // HOLD COUNTDOWN: draw remaining seconds at center when phase is "hold"
    if (
      phase === "hold" &&
      typeof holdSecondsTotal === "number" &&
      holdSecondsTotal > 0
    ) {
      // estimate remaining from smooth radius drift (or use progress01 if upstream sends it, but we froze p)
      // Prefer using progress01 for time since upstream should still update it; if it's provided, compute remaining
      const q = clamp01(progress01 ?? 0);
      const remaining = Math.max(0, Math.ceil((1 - q) * holdSecondsTotal));

      ctx.save();
      // Force white for hold countdown number as well
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = 0.9;
      // center text
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // scale font with devicePixelRatio for crispness
      const fontPx = Math.max(16, size * 0.18);
      ctx.font = `600 ${fontPx}px ${getComputedStyle(document.documentElement).getPropertyValue("--font-sans") || "Inter, system-ui, sans-serif"}`;
      ctx.fillText(String(remaining), cx, cy);
      ctx.restore();
    }

    // Breathing guide ring (thin) to emphasize inhale/exhale
    // During exhale, taper line width as it approaches center to enhance collapse perception
    ctx.beginPath();
    ctx.arc(cx, cy, br, 0, Math.PI * 2);
    ctx.strokeStyle = smooth.current.color;
    const exhaleTaper =
      phase === "exhale"
        ? Math.max(1.5 * dpr, lineW * 0.35)
        : Math.max(2 * dpr, lineW * 0.45);
    ctx.lineWidth = exhaleTaper;
    ctx.globalAlpha = reducedMotion ? 0.25 : 0.35;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Note: nothing after this point uses the scale; all drawing above was scaled
  }, [progress01, phase, size, dpr, colors, reducedMotion]);

  return (
    <div style={{ width: size, height: size }} className="mx-auto">
      <canvas ref={canvasRef} aria-hidden />
    </div>
  );
}
