import {
  CAR_LENGTH_M,
  CROSSING_LEFT_X_M,
  CROSSING_RIGHT_X_M,
  CROSSING_WIDTH_M,
  DOOR_CLOSE,
  DOOR_OPEN,
  DOOR_X_M,
  DROP_ZONE_END_M,
  LANE_WIDTH_M,
  OPPOSITE_PAVEMENT_WIDTH_M,
  PAVEMENT_WIDTH_M,
  STREET_LENGTH_M,
  zoneStart,
} from "src/lib/petoIAdeu/constants";
import { type Car, type Dot, type SimState } from "src/lib/petoIAdeu/step";
import styles from "./index.module.css";

/**
 * Across the street, distances are drawn Y_STRETCH times their length: in a 600 px tall box the 120 m street is 5 px a
 * metre, and a 3.5 m lane is 28 px wide. Along the street, metres are metres (the viewBox is in metres).
 */
const Y_STRETCH = 1.6;
/** Height of the school building strip, in drawing units */
const SCHOOL_H = 6;
/** Width of a car, in metres */
const CAR_WIDTH_M = 1.8;
/** Door width, in metres */
const DOOR_W = 3;

/** Drawing y for a distance across the street in metres from the school front */
const Y = (m: number) => SCHOOL_H + m * Y_STRETCH;
const KERB = Y(PAVEMENT_WIDTH_M);
const LANE_BOTTOM = Y(PAVEMENT_WIDTH_M + LANE_WIDTH_M);
const HEIGHT = Y(PAVEMENT_WIDTH_M + LANE_WIDTH_M + OPPOSITE_PAVEMENT_WIDTH_M);

/** The stripes of a zebra crossing: bars along the street, half a metre wide and half a metre apart, across the lane */
const STRIPES = Array.from({ length: Math.floor(LANE_WIDTH_M / 1) }, (_, i) => PAVEMENT_WIDTH_M + 0.4 + i);

/** How far a person strays from a straight line, at most, in metres */
const WOBBLE_M = 0.25;

/**
 * A person's sway while walking, drawn only (the model walks straight): a smooth offset that depends on where the
 * child is along the way (`at`), not on time, so it's still while waiting and looks the same at any speed.
 */
const wobble = (id: number, at: number, k: number) =>
  WOBBLE_M * (0.6 * Math.sin(at * 0.9 + id * 1.7 * k) + 0.4 * Math.sin(at * 2.3 + id * 0.6 + k));

/** A car's colour class: a family's or a passing car's, moving or stopped (queuing, or dropping children off) */
const carClass = (c: Car) => {
  const moving = c.moving && c.phase !== "dropping";
  if (c.through) return moving ? styles.throughMoving : styles.throughQueuing;
  return moving ? styles.carMoving : styles.carQueuing;
};

/** A person's colour class: children by how they arrived, or a parent walking back */
const personClass = (d: Dot) => {
  if (d.kind === "parent") return styles.parent;
  return d.fromCar ? styles.childCar : styles.childFoot;
};

/**
 * Top-down SVG of the street in one state of the simulation, turned to run bottom to top: the school on the left,
 * cars driving up. It is drawn along x and turned as a whole, so labels read upwards.
 */
export default function Street({ state }: { state: SimState }) {
  const start = zoneStart(state.zoneCars);
  const open = state.t >= DOOR_OPEN && state.t < DOOR_CLOSE;
  const carTop = KERB + 0.35 * Y_STRETCH;
  const carH = CAR_WIDTH_M * Y_STRETCH;
  return (
    <svg
      className={styles.street}
      viewBox={`0 0 ${HEIGHT} ${STREET_LENGTH_M}`}
      role="img"
      aria-label="Carrer amb la zona de petó i adéu davant la porta de l'escola"
    >
      <g transform={`translate(0 ${STREET_LENGTH_M}) rotate(-90)`}>
        <rect className={styles.opposite} x={0} y={LANE_BOTTOM} width={STREET_LENGTH_M} height={HEIGHT - LANE_BOTTOM} />
        <rect className={styles.road} x={0} y={KERB} width={STREET_LENGTH_M} height={LANE_BOTTOM - KERB} />
        <rect className={styles.zone} x={start} y={KERB} width={DROP_ZONE_END_M - start} height={LANE_BOTTOM - KERB} />
        <text className={styles.zoneLabel} x={(start + DROP_ZONE_END_M) / 2} y={LANE_BOTTOM - 0.6}>
          petó i adéu
        </text>
        {[CROSSING_LEFT_X_M, CROSSING_RIGHT_X_M].map((cx) =>
          STRIPES.map((m) => (
            <rect
              key={`${cx}-${m}`}
              className={styles.zebra}
              x={cx - CROSSING_WIDTH_M / 2}
              y={Y(m)}
              width={CROSSING_WIDTH_M}
              height={0.5 * Y_STRETCH}
            />
          )),
        )}
        <rect className={styles.pavement} x={0} y={SCHOOL_H} width={STREET_LENGTH_M} height={KERB - SCHOOL_H} />
        <line className={styles.zoneKerb} x1={start} x2={DROP_ZONE_END_M} y1={KERB} y2={KERB} />
        <rect className={styles.school} x={0} y={0} width={STREET_LENGTH_M} height={SCHOOL_H} />
        <text className={styles.schoolLabel} x={2} y={SCHOOL_H - 1.8}>
          escola
        </text>
        <rect
          className={open ? styles.doorOpen : styles.door}
          x={DOOR_X_M - DOOR_W / 2}
          y={SCHOOL_H - 1.2}
          width={DOOR_W}
          height={1.2}
        />
        <text className={styles.doorLabel} x={DOOR_X_M} y={SCHOOL_H - 2}>
          {open ? "porta oberta" : "porta tancada"}
        </text>

        {state.cars.map((c) => (
          <g key={c.id}>
            <rect
              className={carClass(c)}
              x={c.x - CAR_LENGTH_M}
              y={carTop}
              width={CAR_LENGTH_M}
              height={carH}
              rx={0.8}
            />
            {c.phase === "dropping" && (
              <circle
                className={styles.ring}
                cx={c.x - CAR_LENGTH_M / 2}
                cy={carTop + carH / 2}
                r={1}
                pathLength={1}
                strokeDasharray={`${Math.max(0, c.dwellLeft / state.dwellS)} 1`}
              />
            )}
          </g>
        ))}

        {state.dots.map((d) => (
          <circle
            key={d.id}
            className={personClass(d)}
            cx={d.x + wobble(d.id, d.y, 1)}
            cy={Y(d.y + wobble(d.id, d.x, 2))}
            r={0.6}
          />
        ))}
      </g>
    </svg>
  );
}
