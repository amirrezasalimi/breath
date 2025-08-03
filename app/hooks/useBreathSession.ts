import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getTechnique, type Technique, type Phase } from "../lib/techniques";

export type SessionOptions = {
  techniqueId: string;
  totalMinutes?: number;
  sound?: boolean;
  haptics?: boolean;
};

export type SessionState = {
  running: boolean;
  paused: boolean;
  elapsedSec: number;
  remainingSec: number;
  cycleElapsedSec: number;
  currentPhase: Phase;
  currentPhaseRemaining: number;
  technique: Technique;
};

function now() {
  return performance.now();
}

export function useBreathSession(opts: SessionOptions) {
  const technique =
    useMemo(() => getTechnique(opts.techniqueId)!, [opts.techniqueId]) ??
    getTechnique("box-4-4-4-4")!;
  const totalSeconds = (opts.totalMinutes ?? technique.recommendedMinutes) * 60;

  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startTsRef = useRef<number>(0);
  const pausedAccumRef = useRef<number>(0);
  const pauseStartRef = useRef<number | null>(null);

  // derived
  const remainingSec = Math.max(0, totalSeconds - elapsedSec);
  const cycleLen = technique.cycleSeconds;

  // audio beep
  const beepRef = useRef<AudioContext | null>(null);
  const playBeep = useCallback(
    (freq = 660, durMs = 80, gain = 0.04) => {
      if (!opts.sound) return;
      try {
        if (!beepRef.current) {
          const AnyWindow = window as unknown as {
            AudioContext?: typeof AudioContext;
            webkitAudioContext?: typeof AudioContext;
          };
          const Ctor = AnyWindow.AudioContext ?? AnyWindow.webkitAudioContext;
          if (!Ctor) return;
          beepRef.current = new Ctor();
        }
        const ctx = beepRef.current;
        if (!ctx) return;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        g.gain.value = gain;
        osc.connect(g);
        g.connect(ctx.destination);
        const t = ctx.currentTime;
        osc.start(t);
        osc.stop(t + durMs / 1000);
      } catch {}
    },
    [opts.sound]
  );

  const vibrate = useCallback(
    (pattern: number | number[]) => {
      if (!opts.haptics) return;
      if ("vibrate" in navigator) {
        // @ts-ignore
        navigator.vibrate(pattern);
      }
    },
    [opts.haptics]
  );

  // compute current phase from cycleElapsed
  const getPhaseAt = useCallback(
    (cycleElapsed: number): { phase: Phase; phaseRemaining: number } => {
      let t = cycleElapsed % cycleLen;
      for (const step of technique.pattern) {
        if (t <= step.seconds - 1e-6) {
          return {
            phase: step.phase,
            phaseRemaining: Math.max(0, step.seconds - t),
          };
        }
        t -= step.seconds;
      }
      // fallback to last step
      const last = technique.pattern[technique.pattern.length - 1];
      return {
        phase: last.phase,
        phaseRemaining: Math.max(0, last.seconds - t),
      };
    },
    [technique.pattern, cycleLen]
  );

  const [cycleElapsedSec, setCycleElapsedSec] = useState(0);
  const { phase: currentPhase, phaseRemaining: currentPhaseRemaining } =
    getPhaseAt(cycleElapsedSec);

  const tick = useCallback(() => {
    const n = now();
    const startedAt = startTsRef.current;
    const pausedAccum = pausedAccumRef.current;
    const elapsed = Math.max(0, (n - startedAt - pausedAccum) / 1000);
    setElapsedSec(elapsed);
    const cyc = elapsed % cycleLen;
    setCycleElapsedSec(cyc);

    if (elapsed >= totalSeconds) {
      stop();
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [cycleLen, totalSeconds]);

  const start = useCallback(() => {
    if (running) return;
    startTsRef.current = now();
    pausedAccumRef.current = 0;
    pauseStartRef.current = null;
    setElapsedSec(0);
    setCycleElapsedSec(0);
    setRunning(true);
    setPaused(false);
    rafRef.current = requestAnimationFrame(tick);
    playBeep(720, 120);
    vibrate(20);
  }, [running, tick, playBeep, vibrate]);

  const pause = useCallback(() => {
    if (!running || paused) return;
    setPaused(true);
    pauseStartRef.current = now();
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    playBeep(480, 80);
    vibrate([10, 30, 10]);
  }, [running, paused, playBeep, vibrate]);

  const resume = useCallback(() => {
    if (!running || !paused) return;
    setPaused(false);
    const ps = pauseStartRef.current ?? now();
    pausedAccumRef.current += now() - ps;
    pauseStartRef.current = null;
    rafRef.current = requestAnimationFrame(tick);
    playBeep(660, 100);
    vibrate(15);
  }, [running, paused, tick, playBeep, vibrate]);

  const stop = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setRunning(false);
    setPaused(false);
    playBeep(360, 120);
    vibrate([25, 25, 25]);
  }, [playBeep, vibrate]);

  // phase boundary signals
  const lastPhaseRef = useRef<Phase | null>(null);
  useEffect(() => {
    if (!running || paused) return;
    const prev = lastPhaseRef.current;
    if (prev !== currentPhase) {
      lastPhaseRef.current = currentPhase;
      // subtle cues each boundary
      switch (currentPhase) {
        case "inhale":
          playBeep(780, 60, 0.035);
          break;
        case "hold":
          playBeep(520, 40, 0.03);
          break;
        case "exhale":
          playBeep(620, 50, 0.03);
          break;
        case "rest":
          playBeep(420, 50, 0.03);
          break;
      }
      vibrate(8);
    }
  }, [currentPhase, running, paused, playBeep, vibrate]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (beepRef.current) {
        // try to close audio context
        try {
          beepRef.current.close();
        } catch {}
        beepRef.current = null;
      }
    };
  }, []);

  const state: SessionState = {
    running,
    paused,
    elapsedSec,
    remainingSec,
    cycleElapsedSec,
    currentPhase,
    currentPhaseRemaining,
    technique,
  };

  return {
    state,
    start,
    pause,
    resume,
    stop,
  };
}
