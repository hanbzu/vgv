import { Collapsible } from "@base-ui/react/collapsible";
import PetoIAdeuSim, { ZoneCarsControl } from "src/components/PetoIAdeuSim";
import { ASSUMPTIONS } from "src/lib/petoIAdeu/constants";
import styles from "./PetoIAdeu.module.css";

/** The petó i adéu page, in Catalan, public and standalone (no menu to the other pages): the simulation with its intro and, folded away, the table of parameters it rests on */
export default function PetoIAdeu() {
  return (
    <div className={styles.page}>
      <PetoIAdeuSim>
        <h1>Simulem un petó i adéu?</h1>
        <p>
          Un <b>petó i adéu</b> és un tros de vorera on els cotxes s'aturen un moment per deixar els infants a la porta
          de l'escola. Sense saturar l'entorn de l'escola, una zona així només pot atendre uns pocs cotxes per minut. El
          problema: tothom ha d'arribar a pocs minuts de les hores d'entrada i sortida de l'escola.
        </p>
        <p>
          <b>Caminant i en bici, hi cabem totes. Però només hi ha espai per uns pocs cotxes.</b> Moveu els controls i
          mireu què passa al carrer quan més famílies hi venen en cotxe.
        </p>
      </PetoIAdeuSim>

      <Collapsible.Root className={styles.params}>
        <Collapsible.Trigger className={styles.paramsTrigger}>Paràmetres</Collapsible.Trigger>
        <Collapsible.Panel>
          <div className={styles.paramsControl}>
            <ZoneCarsControl />
          </div>
          <p>
            Tots els números de la simulació. Els marcats com a <span className={styles.guess}>suposició</span> no estan
            mesurats: si en teniu dades millors, digueu-nos-ho.
          </p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Què</th>
                  <th>Valor</th>
                  <th>Per què</th>
                  <th>Font</th>
                </tr>
              </thead>
              <tbody>
                {ASSUMPTIONS.map((a) => (
                  <tr key={a.name}>
                    <td>
                      {a.label}
                      <code>{a.name}</code>
                    </td>
                    <td className={styles.valueCell}>{a.value}</td>
                    <td>{a.explanation}</td>
                    <td>{a.guess ? <span className={styles.guess}>suposició</span> : a.source}</td>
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
