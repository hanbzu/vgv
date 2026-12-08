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

- Five sliders set a run: children arriving and share by car in the simulation, plus places in the drop-off zone
  (2–6 cars), dwell time and through traffic in the folded «Paràmetres de la simulació» section. The zone always ends
  at `DROP_ZONE_END_M` and grows to the left (`zoneStart`).
- `constants.ts`: the full model catalogue, with public assumptions and code-only details. The page shows the selected
  public rows and live controls from `PUBLIC_ASSUMPTIONS` and `CONTROL_ASSUMPTIONS`.
- `PARENTS_PER_WALKING_CHILD` is 0.5: one returning parent for every two children arriving on foot. Parents are
  independent walking agents, not paired visually with particular children.
- Internal timing: `SIM_START` is 8:52, `DOOR_CLOSE` is 9:05, `SIM_END` gives the latest parents time to return, and
  `DT_S` advances the simulation in 0.1-second steps.
- `random.ts`: a seeded PRNG (mulberry32) and the triangular draw. Same sliders, same run.
- `arrivals.ts`: (children, car share, seed) → cars (1 or 2 children each, `CHILDREN_PER_CAR` on average) and walking
  groups (`WALK_GROUP_SIZE`), each with an arrival time from a triangular distribution. Cars come later (8:53 – 8:58 –
  9:03): the adult can't get out, so the child can't wait alone at the door; a family that would come later parks
  instead, and isn't in the simulation. Parents use the same walking arrival distribution and return to the street edge
  after the door opens. Children on foot, with an adult or older siblings, can come early and wait, but most aim for
  8:55 – 9:05 (8:52 – 8:57 – 9:05: about 86 % in that window, 62 % in 8:55 – 9:00).
- `step.ts`: (state, dt) → state. The state is one plain object (`SimState`), available through the dev-only page
  inspector and as `window.__petoIAdeu` in development.

## Rules of one step

The run goes from `SIM_START` (8:52, when the first family is due) to `SIM_END`, shortly after `DOOR_CLOSE` (9:05):
after the door closes children go in through reception, while adults who walked them return to the street edge.
`step()` itself doesn't stop at `SIM_END`, so tests can run until everyone has left the simulation.

1. **Children** walk at `CHILD_WALK_SPEED_MS` along their path (each along their own line across the pavement, and
   at their own spot on a crossing: a fixed offset per child, from its id). The page draws them with a slight sway
   (`wobble` in `Street.tsx`); the model walks them straight. to a spot in front of the door. Before `DOOR_OPEN`
   (8:55) they wait there, scattered over `WAIT_AREA_M` of pavement; then they go in. Late means not in when the
   door closes: `outside()` counts everyone already here and not inside (in a car or on foot), and at `DOOR_CLOSE`,
   when the run ends, those are the late ones.
2. **Parents** arrive independently at the same four possible origins. They wait near the door until it opens, then
   walk back along the reverse route. Parents are not counted as children inside or late.
3. **Walking groups** whose time has come appear at one of four ends: either end of the school-side pavement, or of the
   opposite pavement (`WALK_FROM_LEFT_SHARE`, `WALK_OPPOSITE_SHARE`), a child a fixed offset from the next. Those on
   the opposite pavement cross at the zebra crossing on their side. At its kerb they wait while a car is driving
   across.
4. **Cars**, front to back. Each advances `min(speed × dt, room to the car in front − gap)`. One that hasn't dropped
   off yet also stops at the zone's end: it pulls up to the front of the zone, so that a second car fits behind it.
   A car **entirely inside the zone** that can't go further (zone's end, or the car in front) stops for `DWELL_S`,
   letting children out at the end of that interval, staggered by `CHILD_EXIT_INTERVAL_S` when there is more than one,
   then drives off. Cars never overtake: a car that has dropped off
   waits behind one still dropping. A car that hasn't reached a zebra crossing stops `CAR_GAP_M` before it while a
   child is on it, waiting at its kerb, or within `APPROACH_M` of it, and also when there's no room past it to clear
   it: cars never stop on a crossing.
5. **Through traffic** (`THROUGH_PER_HOUR`) enters like any car, at random times at a steady rate over the whole
   run, from its own random generator. It never stops in the zone, but it can't overtake either, so it waits in the
   same queue, and gives way at the crossings.
6. **A new car** enters nose first at 0 m when its time has come and the last car has left room; until then it waits
   off screen, and counts in the queue.

The queue is every car stopped without dropping off, plus those off screen, at `CAR_LENGTH_M + CAR_GAP_M` each.
