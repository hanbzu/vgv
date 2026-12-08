# src/lib/petoIAdeu — the petó i adéu simulation

What happens at a school drop-off zone ("petó i adéu") at 9:00. Unlike the map, this runs in the browser, from the
numbers in `constants.ts` alone: no data inputs. The page (`peto-i-adeu.html`) draws it with
`src/components/PetoIAdeuSim/`.

```
  escola ·························· [PORTA] ····································
  ← pavement (school side) ········ waiting area ······························ →
  ════════════════════════════════════╤═╤════════════════════════════════╤═╤══════
   car → car → car →                  │ │ car →      ┊ DROP ZONE ┊        │ │   (one lane, one way, left → right)
  ════════════════════════════════════╧═╧════════════════════════════════╧═╧══════
  ← opposite pavement          zebra (45 m) ↑                  zebra (101 m) ↑    →
  0 m                                                             STREET_LENGTH_M
```

- Three sliders set a run: children arriving and share by car in the simulation, plus places in the drop-off zone
  (2–6 cars) in the folded «Paràmetres» section. The zone always ends at `DROP_ZONE_END_M` and grows to the left
  (`zoneStart`).
- `constants.ts`: every number used by the model. The page's public assumptions table is `ASSUMPTIONS`; internal
  timing constants are documented here instead of shown as parameters.
- Internal timing: `SIM_START` is 8:52, `SIM_END` is 9:05 (`DOOR_CLOSE`), and `DT_S` advances the simulation in
  0.1-second steps.
- `random.ts`: a seeded PRNG (mulberry32) and the triangular draw. Same sliders, same run.
- `arrivals.ts`: (children, car share, seed) → cars (1 or 2 children each, `CHILDREN_PER_CAR` on average) and walking
  groups (`WALK_GROUP_SIZE`), each with an arrival time from a triangular distribution. Cars come later (8:53 – 8:58 –
  9:03): the adult can't get out, so the child can't wait alone at the door; a family that would come later parks
  instead, and isn't in the simulation. Children on foot, with an adult or older
  siblings, can come early and wait, but most aim for 8:55 – 9:05 (8:52 – 8:57 – 9:05: about 86 % in that window, 62 % in 8:55 – 9:00).
- `step.ts`: (state, dt) → state. The state is one plain object (`SimState`), shown by the page's "veure l'estat" and
  as `window.__petoIAdeu` in development.

## Rules of one step

The run goes from `SIM_START` (8:52, when the first family is due) to `SIM_END`, which is `DOOR_CLOSE` (9:05): after that children go in through
reception, and a petó i adéu makes no sense. `step()` itself doesn't stop there, so tests can run until everyone is in.

1. **Children** walk at `CHILD_WALK_SPEED_MS` along their path (each along their own line across the pavement, and
   at their own spot on a crossing: a fixed offset per child, from its id). The page draws them with a slight sway
   (`wobble` in `Street.tsx`); the model walks them straight. to a spot in front of the door. Before `DOOR_OPEN`
   (8:55) they wait there, scattered over `WAIT_AREA_M` of pavement; then they go in. Late means not in when the
   door closes: `outside()` counts everyone already here and not inside (in a car or on foot), and at `DOOR_CLOSE`,
   when the run ends, those are the late ones.
2. **Walking groups** whose time has come appear at one of four ends: either end of the school-side pavement, or of the
   opposite pavement (`WALK_FROM_LEFT_SHARE`, `WALK_OPPOSITE_SHARE`), a child a fixed offset from the next. Those on
   the opposite pavement cross at the zebra crossing on their side. At its kerb they wait while a car is driving
   across.
3. **Cars**, front to back. Each advances `min(speed × dt, room to the car in front − gap)`. One that hasn't dropped
   off yet also stops at the zone's end: it pulls up to the front of the zone, so that a second car fits behind it.
   A car **entirely inside the zone** that can't go further (zone's end, or the car in front) stops for `DWELL_S`,
   letting children out at the end of that interval, staggered by `CHILD_EXIT_INTERVAL_S` when there is more than one,
   then drives off. Cars never overtake: a car that has dropped off
   waits behind one still dropping. A car that hasn't reached a zebra crossing stops `CAR_GAP_M` before it while a
   child is on it, waiting at its kerb, or within `APPROACH_M` of it, and also when there's no room past it to clear
   it: cars never stop on a crossing.
4. **Through traffic** (`THROUGH_PER_HOUR`) enters like any car, at random times at a steady rate over the whole
   run, from its own random generator. It never stops in the zone, but it can't overtake either, so it waits in the
   same queue, and gives way at the crossings.
5. **A new car** enters nose first at 0 m when its time has come and the last car has left room; until then it waits
   off screen, and counts in the queue.

The queue is every car stopped without dropping off, plus those off screen, at `CAR_LENGTH_M + CAR_GAP_M` each.
