export type Phase = "inhale" | "hold" | "exhale" | "rest";

export type Technique = {
  id: string;
  name: string;
  description: string;
  pattern: Array<{ phase: Phase; seconds: number }>;
  cycleSeconds: number;
  recommendedMinutes: number;
};

const sec = (n: number) => n;

export const TECHNIQUES: Technique[] = [
  {
    id: "box-4-4-4-4",
    name: "Box Breathing",
    description: "Balanced 4-4-4-4. Calm focus and regulation.",
    pattern: [
      { phase: "inhale", seconds: sec(4) },
      { phase: "hold", seconds: sec(4) },
      { phase: "exhale", seconds: sec(4) },
      { phase: "hold", seconds: sec(4) },
    ],
    cycleSeconds: 16,
    recommendedMinutes: 5,
  },
  {
    id: "478",
    name: "4-7-8",
    description: "Wind-down technique, promotes sleep and relaxation.",
    pattern: [
      { phase: "inhale", seconds: sec(4) },
      { phase: "hold", seconds: sec(7) },
      { phase: "exhale", seconds: sec(8) },
    ],
    cycleSeconds: 19,
    recommendedMinutes: 4,
  },
  {
    id: "equal-5",
    name: "Equal Breathing 5s",
    description: "Steady rhythm, equal inhale/exhale.",
    pattern: [
      { phase: "inhale", seconds: sec(5) },
      { phase: "exhale", seconds: sec(5) },
    ],
    cycleSeconds: 10,
    recommendedMinutes: 6,
  },
  {
    id: "resonance-6",
    name: "Resonance 6/min",
    description: "HRV-friendly pace around 6 breaths per minute.",
    pattern: [
      { phase: "inhale", seconds: sec(4) },
      { phase: "exhale", seconds: sec(6) },
    ],
    cycleSeconds: 10,
    recommendedMinutes: 10,
  },
  {
    id: "custom",
    name: "Custom",
    description: "Tune your own pattern and duration.",
    pattern: [
      { phase: "inhale", seconds: sec(4) },
      { phase: "hold", seconds: sec(2) },
      { phase: "exhale", seconds: sec(6) },
    ],
    cycleSeconds: 12,
    recommendedMinutes: 5,
  },
];

export function getTechnique(id: string): Technique | undefined {
  return TECHNIQUES.find((t) => t.id === id);
}

export function formatSeconds(total: number): string {
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
