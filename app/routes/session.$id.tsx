import { useEffect, useMemo } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import BreathCanvas from "../components/BreathCanvas";
import { useBreathSession } from "../hooks/useBreathSession";
import { getTechnique, formatSeconds } from "../lib/techniques";
import { Page, NavBar, Button, StatTiles } from "../components/ui";

export default function SessionRoute() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [sp, setSp] = useSearchParams();
  const techniqueId = id ?? "box-4-4-4-4";
  const minutes =
    Number(sp.get("m") ?? "") ||
    getTechnique(techniqueId)?.recommendedMinutes ||
    5;
  const sound = sp.get("sound") !== "off";
  const haptics = sp.get("h") !== "off";

  const { state, start, pause, resume, stop } = useBreathSession({
    techniqueId,
    totalMinutes: minutes,
    sound,
    haptics,
  });

  // Start only once on mount to avoid re-start loops caused by changing function identities
  useEffect(() => {
    start();
    return () => {
      stop();
    };
    // We intentionally run only on mount/unmount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reducedMotion = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );

  const progress01 = (() => {
    const step = state.technique.pattern.find(
      (p) => p.phase === state.currentPhase
    );
    const total = step?.seconds ?? 1;
    const done = Math.max(
      0,
      (step?.seconds ?? 1) - state.currentPhaseRemaining
    );
    return Math.min(1, done / total);
  })();

  const handleToggleSound = () => {
    setSp(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("sound", sound ? "off" : "on");
        return next;
      },
      { replace: true }
    );
  };

  const handleToggleH = () => {
    setSp(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("h", haptics ? "off" : "on");
        return next;
      },
      { replace: true }
    );
  };

  const exitSession = () => {
    stop();
    navigate("/");
  };

  return (
    <Page>
      <NavBar title={state.technique.name} backTo="/" />
      <div className="opacity-70 -mt-2 text-xs text-center">{minutes} min</div>

      {/* Center canvas in available space; push controls to bottom */}
      <section className="flex flex-col justify-center items-center mt-4">
        <BreathCanvas
          progress01={progress01}
          phase={state.currentPhase}
          reducedMotion={reducedMotion}
          size={320}
          holdSecondsTotal={
            state.currentPhase === "hold"
              ? state.technique.pattern.find((p) => p.phase === "hold")?.seconds
              : undefined
          }
          phaseRemainingSec={state.currentPhaseRemaining}
        />
      </section>

      <div className="mt-6">
        <StatTiles
          leftLabel="Elapsed"
          leftValue={formatSeconds(state.elapsedSec)}
          rightLabel="Remaining"
          rightValue={formatSeconds(state.remainingSec)}
        />
      </div>

      {/* Sticky bottom controls */}
      <section className="right-0 bottom-0 left-0 fixed bg-[hsl(var(--color-bg)/0.6)] backdrop-blur-md mx-auto px-5 pt-3 pb-6 max-w-[46rem]">
        <div className="gap-3 grid grid-cols-3">
          {!state.paused ? (
            <Button onClick={pause}>Pause</Button>
          ) : (
            <Button onClick={resume}>Resume</Button>
          )}
          <Button
            onClick={handleToggleSound}
            className={sound ? "" : "opacity-60"}
            aria-pressed={sound}
          >
            Sound
          </Button>
          <Button
            onClick={handleToggleH}
            className={haptics ? "" : "opacity-60"}
            aria-pressed={haptics}
          >
            Haptics
          </Button>
        </div>
      </section>
    </Page>
  );
}
