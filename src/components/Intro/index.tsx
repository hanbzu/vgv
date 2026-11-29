import styles from "./index.module.css";

/** The three lights, top to bottom, and what each colour means on the map */
const LIGHTS = [
  { colour: "red", name: "Vermell", what: "Cotxes: calçada i aparcament." },
  { colour: "yellow", name: "Groc", what: "Persones: voreres, places i carrers de vianants." },
  { colour: "green", name: "Verd", what: "Natura on es pot entrar: parcs, jardins i camps." },
] as const;

/** The opening of the map page: what VGV shows and why, beside a traffic light that explains the colours */
export default function Intro() {
  return (
    <section className={styles.intro}>
      <h1 className={styles.title}>Tenim espais segurs al voltant de les nostres escoles?</h1>
      <div className={styles.text}>
        <p>
          Els estudis disponibles arriben a la conclusió que, per garantir la seguretat i la independència dels nostres
          infants, cal adaptar l'entorn de les escoles per reduir el trànsit, la seva velocitat, i afegir més espais
          d'estada i espais verds. Ho seguim cada mes amb dades d'OpenStreetMap i ho comparem amb els compromisos de
          l'Ajuntament.
        </p>
        <p>
          La nostra voluntat és treballar amb l'Ajuntament per avançar en aquesta direcció. En aquesta pàgina, analitzem
          la situació actual, els compromisos de l'Ajuntament i les nostres peticions.
        </p>
      </div>
      <figure className={styles.key}>
        <div className={styles.signal}>
          <div className={styles.housing} aria-hidden="true" />
          {LIGHTS.map((l, i) => (
            <div key={l.colour} className={styles.row} style={{ gridRow: i + 1 }}>
              <span className={styles.lamp} style={{ background: `var(--color-cat-${l.colour})` }} aria-hidden="true" />
              <p className={styles.meaning}>
                <strong>{l.name}</strong> {l.what}
              </p>
            </div>
          ))}
        </div>
      </figure>
    </section>
  );
}
