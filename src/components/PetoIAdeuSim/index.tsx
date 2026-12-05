import { useEffect, useState } from "react";
import { useAtom } from "jotai";
import { Button } from "@base-ui/react/button";
import { Slider } from "@base-ui/react/slider";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { peakCarsPerMin, split } from "src/lib/petoIAdeu/arrivals";
import {
  CAR_GAP_M,
  CAR_LENGTH_M,
  CAR_SPEED_MS,
  DT_S,
  DOOR_CLOSE,
  SEED,
  SIM_END,
  STREET_LENGTH_M,
  ZONE_CARS_MAX,
  ZONE_CARS_MIN,
  formatClock,
  zoneCapacityPerMin,
  zoneLength,
} from "src/lib/petoIAdeu/constants";
import { initialState, inside, outside, queueNow, step, type SimState } from "src/lib/petoIAdeu/step";
import { carShareAtom, childrenAtom, zoneCarsAtom } from "src/store";
import Street from "./Street";
import styles from "./index.module.css";

const SPEEDS = [1, 10, 30] as const;

/** A number in Catalan, with at most `digits` decimals */
const num = (n: number, digits = 0) => n.toLocaleString("ca", { maximumFractionDigits: digits });

declare global {
  interface Window {
    /** The simulation's current state, in development */
    __petoIAdeu?: SimState;
  }
}

type SliderFieldProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  /** The value as printed next to the slider */
  shown: string;
  onChange: (v: number) => void;
  /** A note under the slider */
  children?: React.ReactNode;
};

/** A labelled slider with its value printed next to it, and an optional note under it */
function SliderField({ label, value, min, max, step, shown, onChange, children }: SliderFieldProps) {
  return (
    <div className={styles.field}>
      <span className={styles.caption}>{label}</span>
      <div className={styles.sliderRow}>
        <Slider.Root className={styles.slider} value={value} min={min} max={max} step={step} onValueChange={onChange}>
          <Slider.Control className={styles.control}>
            <Slider.Track className={styles.track}>
              <Slider.Indicator className={styles.indicator} />
              <Slider.Thumb className={styles.thumb} getAriaLabel={() => label} />
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
        <span className={styles.value}>{shown}</span>
      </div>
      {children && <span className={styles.note}>{children}</span>}
    </div>
  );
}

/** The petó i adéu simulation: three sliders, playback, the street and live counters */
export default function PetoIAdeuSim() {
  const [children, setChildren] = useAtom(childrenAtom);
  const [carShare, setCarShare] = useAtom(carShareAtom);
  const [zoneCars, setZoneCars] = useAtom(zoneCarsAtom);
  const [sim, setSim] = useState(() => initialState(children, carShare, SEED, { zoneCars }));
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(10);
  const [showState, setShowState] = useState(false);

  /** Starts the run again from SIM_START with these slider values */
  const restart = (c: number, share: number, zone: number) => {
    setSim(initialState(c, share, SEED, { zoneCars: zone }));
    setPlaying(true);
  };

  // Each animation frame runs as many steps as the simulated time that has passed at this speed
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let owed = 0;
    let frame = requestAnimationFrame(function tick(now) {
      owed += (Math.min(now - last, 100) / 1000) * speed;
      last = now;
      const n = Math.floor(owed / DT_S);
      owed -= n * DT_S;
      if (n > 0)
        setSim((s) => {
          for (let i = 0; i < n && s.t < SIM_END; i++) s = step(s, DT_S);
          return s;
        });
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, speed]);

  const over = sim.t >= SIM_END;
  useEffect(() => {
    if (over) setPlaying(false);
  }, [over]);

  useEffect(() => {
    if (import.meta.env.DEV) window.__petoIAdeu = sim;
  }, [sim]);

  const { byCar, onFoot } = split(children, carShare);
  const queue = queueNow(sim);
  const carM = CAR_LENGTH_M + CAR_GAP_M;
  const c = sim.counters;
  const out = outside(sim);

  return (
    <div className={styles.sim}>
      <div className={styles.controls}>
        <SliderField
          label="Infants que arriben a les 9:00"
          value={children}
          min={0}
          max={600}
          step={5}
          shown={String(children)}
          onChange={(v) => {
            setChildren(v);
            restart(v, carShare, zoneCars);
          }}
        />
        <SliderField
          label="Famílies que venen en cotxe"
          value={Math.round(carShare * 1000) / 10}
          min={0}
          max={100}
          step={1}
          shown={`${num(carShare * 100, 1)} %`}
          onChange={(v) => {
            setCarShare(v / 100);
            restart(children, v / 100, zoneCars);
          }}
        >
          {byCar} infants en cotxe (≈ {sim.carsTotal} cotxes) · {onFoot} a peu · {sim.throughTotal} cotxes de pas
        </SliderField>
        <SliderField
          label="Places al petó i adéu"
          value={zoneCars}
          min={ZONE_CARS_MIN}
          max={ZONE_CARS_MAX}
          step={1}
          shown={`${zoneCars} cotxes`}
          onChange={(v) => {
            setZoneCars(v);
            restart(children, carShare, v);
          }}
        >
          {num(zoneLength(zoneCars), 1)} m de vorera
        </SliderField>
      </div>

      <p className={styles.argument}>
        La zona pot atendre uns <strong>{num(zoneCapacityPerMin(zoneCars), 1)} cotxes per minut</strong>. En el minut de
        més arribades n'arriben uns <strong>{num(peakCarsPerMin(byCar), 1)}</strong>.
      </p>

      <div className={styles.playback}>
        <Button className={styles.button} onClick={() => setPlaying(!playing)} disabled={over}>
          {playing ? "Pausa" : "Reprèn"}
        </Button>
        <Button className={styles.button} onClick={() => restart(children, carShare, zoneCars)}>
          Torna a començar
        </Button>
        <ToggleGroup
          className={styles.group}
          value={[String(speed)]}
          onValueChange={(v) => v[0] && setSpeed(Number(v[0]) as (typeof SPEEDS)[number])}
          aria-label="Velocitat"
        >
          {SPEEDS.map((s) => (
            <Toggle key={s} value={String(s)} className={styles.option}>
              {s}×
            </Toggle>
          ))}
        </ToggleGroup>
        <span className={sim.t >= DOOR_CLOSE ? `${styles.clock} ${styles.late}` : styles.clock}>
          {formatClock(sim.t)}
        </span>
      </div>

      <Street state={sim} />

      <ul className={styles.legend}>
        <li>
          <span className={`${styles.swatch} ${styles.carMoving}`} /> cotxe en marxa
        </li>
        <li>
          <span className={`${styles.swatch} ${styles.carQueuing}`} /> cotxe fent cua
        </li>
        <li>
          <span className={`${styles.swatch} ${styles.carDropping}`} /> cotxe deixant infants
        </li>
        <li>
          <span className={`${styles.swatch} ${styles.throughMoving}`} />
          <span className={`${styles.swatch} ${styles.throughQueuing}`} /> cotxe de pas (en marxa, aturat)
        </li>
        <li>
          <span className={`${styles.dot} ${styles.childCar}`} /> infant que baixa d'un cotxe
        </li>
        <li>
          <span className={`${styles.dot} ${styles.childFoot}`} /> infant a peu
        </li>
      </ul>

      <dl className={styles.counters}>
        <div>
          <dt>Cotxes fent cua</dt>
          <dd>
            {queue} ({num(queue * carM)} m)
            <small>
              màxim: {c.maxQueue} ({num(c.maxQueue * carM)} m)
            </small>
          </dd>
        </div>
        <div>
          <dt>Infants dins l'escola</dt>
          <dd>
            {inside(sim)} / {sim.children}
          </dd>
        </div>
        <div>
          <dt>{over ? "Han arribat tard" : "Encara fora"}</dt>
          <dd>
            {out.byCar + out.onFoot}
            <small>
              {out.byCar} en cotxe · {out.onFoot} a peu.{" "}
              {over ? "Quan tanca la porta, entren per consergeria." : "A les 9:05 compten com a tard."}
            </small>
          </dd>
        </div>
        <div>
          <dt>Temps mitjà d'un cotxe al carrer</dt>
          <dd>
            {c.carsGone ? `${num(c.carSeconds / c.carsGone / 60, 1)} min` : "–"}
            <small>
              de pas: {c.throughGone ? `${num(c.throughSeconds / c.throughGone / 60, 1)} min` : "–"} (sense escola, ≈{" "}
              {num((STREET_LENGTH_M + CAR_LENGTH_M) / CAR_SPEED_MS / 60, 1)} min). De l'arribada (cua de fora inclosa) a
              la sortida.
            </small>
          </dd>
        </div>
      </dl>

      <div className={styles.inspect}>
        <Button className={styles.link} onClick={() => setShowState(!showState)}>
          {showState ? "amaga l'estat" : "veure l'estat"}
        </Button>
        {showState && <pre className={styles.state}>{JSON.stringify(sim, null, 1)}</pre>}
      </div>
    </div>
  );
}
