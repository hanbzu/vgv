import ChangeList from "src/components/ChangeList";
import ColourMap from "src/components/ColourMap";
import MapLegend from "src/components/MapLegend";
import ProgressBars from "src/components/ProgressBars";
import SiteNav from "src/components/SiteNav";
import type { Indicators } from "src/lib/indicators";
import { shortName } from "src/lib/places";
import type { Report as ReportData, ReportSchool } from "src/lib/results";
import { SCENARIOS, type ScenarioId } from "src/lib/scenarios";
import { WALK_MIN } from "src/lib/walk";
import { useReport, useSchoolResult } from "src/useResults";
import styles from "./Report.module.css";

/** The colours, in the order the legend lists them */
const LEGEND = ["red", "shared", "yellow", "green", "closed", "gray", "residual"] as const;

/** Percent, rounded */
const pct = (x: number | undefined) => (x === undefined ? "–" : `${Math.round(x * 100)} %`);

/**
 * The printable report, after the Corredor Mediterráneo's "chequeo": a cover
 * with every school side by side, then one A4 landscape sheet per school with
 * its three maps (today, committed, requested), its progress bars and the
 * changes behind them. Print it from the browser (A4, landscape).
 */
export default function Report() {
  const { data, error } = useReport();
  return (
    <div className={styles.report}>
      <div className={styles.screenOnly}>
        <SiteNav current="report" />
        <p className={styles.hint}>Per imprimir-lo o desar-lo en PDF: Fitxer → Imprimeix (A4 apaïsat).</p>
      </div>
      {error && <p className={styles.error}>{String(error.message ?? error)}</p>}
      {data && (
        <>
          <Cover report={data} />
          {data.schools.map((s) => (
            <SchoolSheet key={s.id} school={s} report={data} />
          ))}
        </>
      )}
    </div>
  );
}

/** The month as words, "novembre de 2026" */
const monthName = (m: string) => new Date(`${m}-01`).toLocaleDateString("ca", { month: "long", year: "numeric" });

/** First sheet: what is measured, and every school's indicators in one table */
function Cover({ report }: { report: ReportData }) {
  /** One cell per scenario of an indicator */
  const cells = (s: ReportSchool, key: keyof Indicators) =>
    SCENARIOS.map((sc) => <td key={sc.id}>{pct(s.scenarios[sc.id]?.[key])}</td>);
  return (
    <section className={styles.sheet}>
      <header className={styles.sheetHead}>
        <h1 className={styles.coverTitle}>Revisió de l'entorn escolar</h1>
        <span className={styles.pill}>{monthName(report.month)}</span>
      </header>
      <div className={styles.coverBody}>
        <div className={styles.coverText}>
          <p>
            Per a cada escola de Sant Cugat, el terreny a {WALK_MIN} minuts a peu, pintat segons qui el pot fer servir,
            amb dades d'OpenStreetMap. Seguim els dos objectius de la Revolta Escolar, menys cotxes i més lents, i
            l'espai que guanyen les persones:
          </p>
          <ul>
            <li>
              <strong>Pocs cotxes:</strong> part de la longitud de carrers on només entren veïns, o ningú.
            </li>
            <li>
              <strong>Trànsit lent:</strong> part dels carrers on el disseny frena els cotxes (plataforma única, passos
              elevats, estretors), no només un senyal.
            </li>
            <li>
              <strong>Espai per a les persones:</strong> part de l'espai públic que és vorera, plaça o verd.
            </li>
          </ul>
          <p>
            Cada escola es mira en tres moments: <strong>ara</strong>, amb els <strong>compromisos</strong> de
            l'Ajuntament fets, i amb el que <strong>demanem</strong>. Un compromís es dona per fet quan ja surt a
            OpenStreetMap.
          </p>
          <MapLegend categories={LEGEND} />
        </div>
        <table className={styles.table}>
          <thead>
            <tr>
              <th rowSpan={2} />
              <th colSpan={3}>Pocs cotxes</th>
              <th colSpan={3}>Trànsit lent</th>
              <th colSpan={3}>Espai per a les persones</th>
            </tr>
            <tr>{[0, 1, 2].flatMap((i) => SCENARIOS.map((sc) => <th key={`${i}${sc.id}`}>{sc.name}</th>))}</tr>
          </thead>
          <tbody>
            {report.schools.map((s) => (
              <tr key={s.id}>
                <th scope="row">{shortName(s.name)}</th>
                {cells(s, "fewCars")}
                {cells(s, "slow")}
                {cells(s, "peopleShare")}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** One school's sheet: the three maps, the bars and the changes */
function SchoolSheet({ school, report }: { school: ReportSchool; report: ReportData }) {
  const promised = school.changes.filter((c) => c.qui === "ajuntament");
  const done = promised.filter((c) => c.done).length;
  return (
    <section className={styles.sheet}>
      <header className={styles.sheetHead}>
        <h2 className={styles.schoolName}>{school.name}</h2>
        <span className={styles.pill}>
          {promised.length ? `${done} de ${promised.length} compromisos fets` : "Sense compromisos registrats"}
        </span>
        <span className={styles.pill}>{monthName(report.month)}</span>
      </header>
      <div className={styles.maps}>
        {SCENARIOS.map((sc) => (
          <ScenarioMap key={sc.id} id={school.id} scenario={sc.id} name={sc.name} has={!!school.scenarios[sc.id]} />
        ))}
        <div className={styles.legend}>
          <MapLegend categories={LEGEND} />
        </div>
      </div>
      <div className={styles.sheetBody}>
        <ProgressBars school={school} startMonth={report.startMonth} month={report.month} />
        <ChangeList changes={school.changes} scenario="demanem" school={school.id} heading="Compromisos i peticions" />
      </div>
    </section>
  );
}

/** One of a school's three maps, or an empty frame when nothing is registered for it */
function ScenarioMap({ id, scenario, name, has }: { id: string; scenario: ScenarioId; name: string; has: boolean }) {
  const { data } = useSchoolResult(has ? id : null, scenario);
  return (
    <figure className={styles.map}>
      <figcaption>{name}</figcaption>
      {data ? (
        <ColourMap layers={data.layers} area={data.area} title={`${data.name} · ${name}`} />
      ) : (
        <div className={styles.empty}>{has ? "Carregant…" : "Res registrat"}</div>
      )}
    </figure>
  );
}
