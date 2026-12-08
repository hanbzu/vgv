import { Collapsible } from "@base-ui/react/collapsible";
import PetoIAdeuSim, { DwellControl, ThroughTrafficControl, ZoneCarsControl } from "src/components/PetoIAdeuSim";
import { CONTROL_ASSUMPTIONS, PUBLIC_ASSUMPTIONS } from "src/lib/petoIAdeu/constants";
import styles from "./PetoIAdeu.module.css";

const PARAMETER_CONTROLS = {
  zoneCars: ZoneCarsControl,
  dwellS: DwellControl,
  throughPerHour: ThroughTrafficControl,
};

/** The petó i adéu page, in Catalan, public and standalone (no menu to the other pages): the simulation with its intro and, folded away, the table of parameters it rests on */
export default function PetoIAdeu() {
  return (
    <div className={styles.page}>
      <PetoIAdeuSim>
        <h1>Petó i adéu: el simulem?</h1>
        <p>
          Un <b>petó i adéu</b> és un tros de vorera on els cotxes s'aturen uns segons sense aparcar i deixen els
          infants a prop de la porta de l'escola. Una zona així només pot atendre uns pocs cotxes per minut. El
          problema: tothom ha d'arribar a pocs minuts de les hores d'entrada i sortida de l'escola. La saturació de
          cotxes al voltant de l'escola genera situacions de risc pels infants i desincentiva l'arribada a peu i en
          bicicleta.
        </p>
        <p>
          <b>Caminant i en bici, hi cabem totes. Però només hi ha espai per uns pocs cotxes.</b> Moveu els controls i
          mireu què passa al carrer quan més famílies hi venen en cotxe.
        </p>
      </PetoIAdeuSim>

      <Collapsible.Root className={styles.params}>
        <Collapsible.Trigger className={styles.paramsTrigger}>Paràmetres de la simulació</Collapsible.Trigger>
        <Collapsible.Panel>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <tbody>
                {CONTROL_ASSUMPTIONS.map((a) => {
                  const Control = a.control ? PARAMETER_CONTROLS[a.control] : undefined;
                  return (
                    <tr key={a.name}>
                      <td>{a.label}</td>
                      <td className={styles.valueCell}>{Control && <Control showLabel={false} stackValue />}</td>
                      <td>
                        {a.explanation}{" "}
                        {a.guess ? (
                          <span className={styles.guess}>suposició</span>
                        ) : (
                          <span className={styles.source}>Font: {a.source}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {PUBLIC_ASSUMPTIONS.map((a) => (
                  <tr key={a.name}>
                    <td>{a.label}</td>
                    <td className={styles.valueCell}>{a.value}</td>
                    <td>
                      {a.explanation}{" "}
                      {a.guess ? (
                        <span className={styles.guess}>suposició</span>
                      ) : (
                        <span className={styles.source}>Font: {a.source}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Collapsible.Panel>
      </Collapsible.Root>
    </div>
  );
}
