import { useEffect, useRef, useState } from "react";
import { useAtom } from "jotai";
import { Button } from "@base-ui/react/button";
import { Slider } from "@base-ui/react/slider";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { split } from "src/lib/petoIAdeu/arrivals";
import {
  DT_S,
  DOOR_CLOSE,
  DWELL_S_MAX,
  DWELL_S_MIN,
  SEED,
  SIM_END,
  THROUGH_PER_HOUR_MAX,
  THROUGH_PER_HOUR_MIN,
  ZONE_CARS_MAX,
  ZONE_CARS_MIN,
  formatClock,
  zoneLength,
} from "src/lib/petoIAdeu/constants";
import { initialState, offScreenQueue, step, type SimState } from "src/lib/petoIAdeu/step";
import { carShareAtom, childrenAtom, dwellSAtom, throughPerHourAtom, zoneCarsAtom } from "src/store";
import Street from "./Street";
import styles from "./index.module.css";

const SPEEDS = [1, 10, 30] as const;

/** A number in Catalan, with at most `digits` decimals */
const num = (n: number, digits = 0) => n.toLocaleString("ca", { maximumFractionDigits: digits });

/** How many of the families come by car, as "1 de cada X" with X rounded, in a sentence */
const carShareSentence = (share: number) => {
  if (share === 0) return "Cap família arriba en cotxe";
  if (share === 1) return "Totes les famílies arriben en cotxe";
  const x = Math.round(1 / share);
  return x === 1 ? "Gairebé totes les famílies arriben en cotxe" : `1 de cada ${x} famílies arriben en cotxe`;
};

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
  /** Whether to show the visible caption above the slider */
  showLabel?: boolean;
  /** Whether to put the value below a full-width slider */
  stackValue?: boolean;
};

/** A labelled slider with its value printed next to it, and an optional note under it */
function SliderField({
  label,
  value,
  min,
  max,
  step,
  shown,
  onChange,
  children,
  showLabel = true,
  stackValue = false,
}: SliderFieldProps) {
  return (
    <div className={styles.field}>
      {showLabel && <span className={styles.caption}>{label}</span>}
      <div className={`${styles.sliderRow} ${stackValue ? styles.stackedSliderRow : ""}`}>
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

/** A pause icon for the playback button. */
const PauseIcon = () => (
  <svg className={styles.icon} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z" />
  </svg>
);

/** A play icon for the playback button. */
const PlayIcon = () => (
  <svg className={styles.icon} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path d="M4 2.75a.75.75 0 0 1 1.14-.64l7.2 4.65a.75.75 0 0 1 0 1.28l-7.2 4.65A.75.75 0 0 1 4 12.05z" />
  </svg>
);

/** A restart icon for the reset button. */
const RestartIcon = () => (
  <svg className={styles.icon} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path
      d="M13.5 5.5A5.5 5.5 0 1 0 14 8M13.5 2.5v3h-3"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
    />
  </svg>
);

/** The capacity slider for the drop-off zone, shown in the folded parameters panel. */
export function ZoneCarsControl({
  showLabel = true,
  stackValue = false,
}: {
  showLabel?: boolean;
  stackValue?: boolean;
}) {
  const [zoneCars, setZoneCars] = useAtom(zoneCarsAtom);

  return (
    <SliderField
      label="Places al petó i adéu"
      value={zoneCars}
      min={ZONE_CARS_MIN}
      max={ZONE_CARS_MAX}
      step={1}
      shown={`${zoneCars} cotxes`}
      onChange={setZoneCars}
      showLabel={showLabel}
      stackValue={stackValue}
    >
      {num(zoneLength(zoneCars), 1)} m de vorera
    </SliderField>
  );
}

/** The dwell-time slider for the parameter panel. */
export function DwellControl({ showLabel = true, stackValue = false }: { showLabel?: boolean; stackValue?: boolean }) {
  const [dwellS, setDwellS] = useAtom(dwellSAtom);

  return (
    <SliderField
      label="Temps aturat per deixar els infants"
      value={dwellS}
      min={DWELL_S_MIN}
      max={DWELL_S_MAX}
      step={5}
      shown={`${dwellS} s`}
      onChange={setDwellS}
      showLabel={showLabel}
      stackValue={stackValue}
    />
  );
}

/** The through-traffic slider for the parameter panel. */
export function ThroughTrafficControl({
  showLabel = true,
  stackValue = false,
}: {
  showLabel?: boolean;
  stackValue?: boolean;
}) {
  const [throughPerHour, setThroughPerHour] = useAtom(throughPerHourAtom);

  return (
    <SliderField
      label="Cotxes de pas"
      value={throughPerHour}
      min={THROUGH_PER_HOUR_MIN}
      max={THROUGH_PER_HOUR_MAX}
      step={10}
      shown={`${throughPerHour} per hora`}
      onChange={setThroughPerHour}
      showLabel={showLabel}
      stackValue={stackValue}
    />
  );
}

/** The petó i adéu simulation: a tall box with the street running up it and the clock, playback and two main sliders inside the school to its left, the legend across the bottom; the intro (children) goes beside it, or above it on a phone */
export default function PetoIAdeuSim({ children: intro }: { children: React.ReactNode }) {
  const [children, setChildren] = useAtom(childrenAtom);
  const [carShare, setCarShare] = useAtom(carShareAtom);
  const [zoneCars] = useAtom(zoneCarsAtom);
  const [dwellS] = useAtom(dwellSAtom);
  const [throughPerHour] = useAtom(throughPerHourAtom);
  const [sim, setSim] = useState(() => initialState(children, carShare, SEED, { zoneCars, dwellS, throughPerHour }));
  const [playing, setPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(10);
  const [showState, setShowState] = useState(false);
  const previousParameters = useRef({ zoneCars, dwellS, throughPerHour });
  const boxRef = useRef<HTMLDivElement>(null);

  /** Starts the first run once at least 30% of the simulation box is visible. */
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    if (typeof IntersectionObserver === "undefined") {
      setHasStarted(true);
      setPlaying(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || entry.intersectionRatio < 0.3) return;
        setHasStarted(true);
        setPlaying(true);
        observer.disconnect();
      },
      { threshold: 0.3 },
    );
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  /** Starts the run again from SIM_START with these slider values */
  const restart = (c: number, share: number, zone: number) => {
    setSim(initialState(c, share, SEED, { zoneCars: zone, dwellS, throughPerHour }));
    if (hasStarted) setPlaying(true);
  };

  // The parameter sliders live outside this component, in the folded parameters panel.
  useEffect(() => {
    const previous = previousParameters.current;
    if (previous.zoneCars === zoneCars && previous.dwellS === dwellS && previous.throughPerHour === throughPerHour)
      return;
    previousParameters.current = { zoneCars, dwellS, throughPerHour };
    setSim(initialState(children, carShare, SEED, { zoneCars, dwellS, throughPerHour }));
    if (hasStarted) setPlaying(true);
  }, [zoneCars, dwellS, throughPerHour, children, carShare, hasStarted]);

  // Each animation frame runs as many steps as the simulated time that has passed at this speed
  useEffect(() => {
    if (!playing || !hasStarted) return;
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
  }, [playing, speed, hasStarted]);

  const over = sim.t >= SIM_END;
  useEffect(() => {
    if (over) setPlaying(false);
  }, [over]);

  useEffect(() => {
    if (import.meta.env.DEV) window.__petoIAdeu = sim;
  }, [sim]);

  const { byCar, onFoot } = split(children, carShare);
  const waiting = offScreenQueue(sim);

  return (
    <div className={styles.sim}>
      <div className={styles.intro}>{intro}</div>
      <div className={styles.box} ref={boxRef}>
        <div className={styles.side}>
          <span className={sim.t >= DOOR_CLOSE ? `${styles.clock} ${styles.late}` : styles.clock}>
            {formatClock(sim.t)}
          </span>
          <p className={styles.share}>{carShareSentence(carShare)}</p>
          <div className={styles.playback}>
            <Button
              className={`${styles.button} ${styles.iconButton}`}
              onClick={() => setPlaying(!playing)}
              disabled={over}
              aria-label={playing ? "Pausa" : "Reprèn"}
              title={playing ? "Pausa" : "Reprèn"}
            >
              {playing ? <PauseIcon /> : <PlayIcon />}
            </Button>
            <Button
              className={`${styles.button} ${styles.iconButton}`}
              onClick={() => restart(children, carShare, zoneCars)}
              aria-label="Torna a començar"
              title="Torna a començar"
            >
              <RestartIcon />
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
          </div>
          <div className={styles.controls}>
            <SliderField
              label="Infants que arriben"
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
          </div>
          {waiting > 0 && (
            <div className={styles.offScreen}>
              +{waiting} {waiting === 1 ? "cotxe" : "cotxes"} fora de la imatge
            </div>
          )}
        </div>
        <Street state={sim} />
        <ul className={styles.legend}>
          <li>
            <span className={`${styles.swatch} ${styles.carMoving}`} />
            <span className={`${styles.swatch} ${styles.carQueuing}`} /> cotxe d'una família
          </li>
          <li>
            <span className={`${styles.swatch} ${styles.throughMoving}`} />
            <span className={`${styles.swatch} ${styles.throughQueuing}`} /> cotxe de pas
          </li>
          <li>
            <span className={`${styles.dot} ${styles.childCar}`} />
            <span className={`${styles.dot} ${styles.childFoot}`} /> infant a peu
          </li>
          <li>
            <span className={`${styles.dot} ${styles.parent}`} /> adult acompanyant
          </li>
        </ul>
      </div>

      {import.meta.env.DEV && (
        <div className={styles.inspect}>
          <Button className={styles.link} onClick={() => setShowState(!showState)}>
            {showState ? "amaga l'estat" : "veure l'estat"}
          </Button>
          {showState && <pre className={styles.state}>{JSON.stringify(sim, null, 1)}</pre>}
        </div>
      )}
    </div>
  );
}
