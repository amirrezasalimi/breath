import type { MetaArgs } from "react-router";
import { useNavigate } from "react-router";
import { TECHNIQUES } from "../lib/techniques";
import { Page, TechniqueCard, Button, Card } from "../components/ui";

export function meta({}: MetaArgs) {
  return [
    { title: "Breath — Guided Breathing" },
    {
      name: "description",
      content:
        "Guided breathing techniques with timers, cues, and a soothing UI.",
    },
  ];
}

export default function Home() {
  const navigate = useNavigate();

  return (
    <Page title="Breath" subtitle="Select a technique to begin">
      <section className="gap-4 grid mt-3">
        {TECHNIQUES.map((t) => (
          <TechniqueCard
            key={t.id}
            name={t.name}
            description={t.description}
            minutes={t.recommendedMinutes}
            onClick={() =>
              navigate(`/session/${t.id}?m=${t.recommendedMinutes}`)
            }
          />
        ))}
      </section>

      <section className="mt-10">
        <div className="opacity-80 mb-3 font-medium text-sm">Quick Start</div>
        <div className="gap-4 grid grid-cols-2">
          <Button
            className="text-center"
            onClick={() => navigate("/session/box-4-4-4-4?m=5")}
          >
            Box 5m
          </Button>
          <Button
            className="text-center"
            onClick={() => navigate("/session/478?m=4")}
          >
            4-7-8 4m
          </Button>
        </div>
      </section>

      <Card className="mt-10 text-xs">
        Tips: Use headphones for subtle cues. Toggle sound/haptics in session.
      </Card>
    </Page>
  );
}
