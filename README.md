# Frost Ferns

Day 7 of [Advent of AI Slop](https://advent-of-slop.quesma.com): "Seasonal foliage".

Live: https://gkapusta.github.io/advent-of-slop-07-seasonal-foliage/

![Frost ferns over a window, with two patches melted clear](public/preview.png)

The only foliage that grows in a Warszawa December grows on the window. The page is a cold pane at night. Frost
starts at the frame and spreads: curved spines, barbs to both sides, finer barbs on those. Each crystal stops where
it meets another, so the pane fills the way real window frost does.

Press and hold to breathe on the glass. The frost melts, drops form, the heavy ones run and leave a track, and then
the patch freezes again from its rim with new ferns. Left alone, the window breathes on itself now and then, so it
never stops.

Under the frost the street is a blur of lights. Through a clear patch it is sharp, and there are things to find in
the windows across the street.

## How the growth works

Growth is done by tips. A tip moves forward a step at a time, draws the line it leaves, and marks the cells it
passes in a grid of 2 px cells. A tip that is about to enter a marked cell stops. A spine sends out barbs, a barb
sends out sub-barbs, and both get shorter towards the end of their parent. That is all of it: the packing, the gaps
between crystals and the fern outline come from those rules.

Two layers are kept. One has the fine ice lines. The other is a soft mask of where the glass is frosted, and the
view behind is drawn blurred through that mask.

## Sources

No external data, pictures, sounds or fonts. Everything is drawn in code on a canvas, and the sounds are
synthesised in the browser. The pelican drawing is reused from my
[day 5 entry](https://github.com/gkapusta/advent-of-slop-05-pelican-on-a-bike).

## How it was made

- Model: Claude Fable 5.2.
- Agent: Claude Code.
- Tokens used: not recorded.

The task of the day asked for a zenlike simulation of lifeforms growing, and which lifeform. The agent proposed
frost on a window, planned the growth model, and wrote the simulation, the street scene and the code in one
session. It tuned the look from screenshots in headless Chrome and tested melting, refreezing, the idle loop and a
phone-size layout there.

## Development

Vite and TypeScript, no runtime dependencies.

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build
```

For testing: `?fast=6` grows the frost faster, `?clear` shows the street with no frost.

The growth is in `src/frost.ts`, the street in `src/scene.ts`, the frame loop and the breath in `src/main.ts`.
Every push to `main` publishes the page on GitHub Pages. Details for agents: [AGENTS.md](AGENTS.md).
