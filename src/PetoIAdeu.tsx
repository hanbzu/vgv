import { Collapsible } from "@base-ui/react/collapsible";
import PetoIAdeuSim from "src/components/PetoIAdeuSim";
import SiteNav from "src/components/SiteNav";
import { ASSUMPTIONS } from "src/lib/petoIAdeu/constants";
import styles from "./PetoIAdeu.module.css";

/** The petó i adéu page, in Catalan: intro, the simulation and, folded away, the table of parameters it rests on */
export default function PetoIAdeu() {
  return (
    <div className={styles.page}>
      <SiteNav current="peto" />
      <h1>Què passa al petó i adéu a les 9:00?</h1>
      <p>
        Un petó i adéu és un tros de vorera on els cotxes s'aturen un moment per deixar els infants a la porta de
        l'escola. Però una zona així només pot atendre uns quants cotxes per minut, i gairebé tothom arriba en els pocs
        minuts abans de les 9:00. Moveu els controls i mireu què passa al carrer quan més famílies hi venen en cotxe.
      </p>

      <PetoIAdeuSim />

      <Collapsible.Root className={styles.params}>
        <Collapsible.Trigger className={styles.paramsTrigger}>Paràmetres</Collapsible.Trigger>
        <Collapsible.Panel>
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
