Breath — Guided Breathing

A minimal React + React Router app for guided breathing techniques with timers, subtle sound cues, and optional haptics. Start on Home to pick a technique; sessions show an animated breathing canvas, elapsed/remaining time, and controls to pause/resume, toggle sound, and haptics.

Features

- Techniques list with quick-start buttons
- Animated breathing canvas
- Elapsed / remaining timers
- Toggleable sound and haptics (via URL params)
- Mobile-friendly UI

Tech stack

- React + React Router
- TypeScript
- Bun (dev server & tooling)
- Utility-first CSS classes

Getting started

1. Install Bun: https://bun.sh
2. Install dependencies:
   bun install
3. Run the dev server:
   bun dev
4. Open:
   http://localhost:3000

Key routes

- / — Home, choose a technique
- /session/:id?m=MINUTES&sound=on|off&h=on|off
  Example: /session/box-4-4-4-4?m=5

Project structure

- app/routes/home.tsx — Home and quick-start
- app/routes/session.$id.tsx — Breathing session and controls
- app/components/ — UI components and BreathCanvas
- app/hooks/useBreathSession.ts — Session state and timing
- app/lib/techniques.ts — Technique definitions

License
MIT
