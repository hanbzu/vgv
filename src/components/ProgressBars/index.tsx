import type { Indicators } from "src/lib/indicators";
import type { ReportSchool } from "src/lib/results";
import styles from "./index.module.css";

type Props = { school: ReportSchool; startMonth: string; month: string };

/** The three indicators, each as a bar from 0 to 100 % */
const MEASURES: { key: keyof Indicators; name: string; what: string }[] = [
  { key: "fewCars", name: "Pocs cotxes", what: "carrers on només entren veïns, o ningú" },
  { key: "slow", name: "Trànsit lent", what: "carrers on el disseny frena els cotxes" },
  { key: "peopleShare", name: "Espai per a les persones", what: "de l'espai públic: voreres, places i verd" },
];

/** Percent, rounded, Catalan style */
const pct = (x: number) => `${Math.round(x * 100)} %`;

/** Hectares with one decimal, Catalan style */
const ha = (x: number) => `${x.toFixed(1).replace(".", ",")} ha`;

/**
 * Where a school stands on the Revolta Escolar's goals, Corredor-style: for
 * each indicator, a bar where it started, today, with the council's
 * commitments and with what we ask.
 */
export default function ProgressBars({ school, startMonth, month }: Props) {
  const { ara, compromis, demanem } = school.scenarios;
  const rows = [
    ...(school.start && startMonth !== month
      ? [{ id: "start", label: `Inici (${startMonth})`, at: school.start }]
      : []),
    { id: "now", label: `Ara (${month})`, at: ara },
    { id: "commit", label: "Compromís", at: compromis },
    { id: "ask", label: "Demanem", at: demanem },
  ];
  return (
    <div className={styles.bars}>
      {MEASURES.map((m) => (
        <section key={m.key} className={styles.measure}>
          <h4 className={styles.name}>
            {m.name} <span className={styles.what}>{m.what}</span>
          </h4>
          {rows.map((r) => (
            <div key={r.id} className={styles.row}>
              <span className={styles.label}>{r.label}</span>
              {r.at ? (
                <span className={styles.track}>
                  <span className={`${styles.bar} ${styles[r.id]}`} style={{ width: `${r.at[m.key] * 100}%` }} />
                  <span className={styles.value}>
                    {pct(r.at[m.key])}
                    {m.key === "peopleShare" && ` · ${ha(r.at.peopleHa)}`}
                  </span>
                </span>
              ) : (
                <span className={styles.none}>
                  {r.id === "commit" ? "cap compromís registrat" : "cap petició registrada"}
                </span>
              )}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
