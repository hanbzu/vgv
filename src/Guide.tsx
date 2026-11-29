import SiteNav from "src/components/SiteNav";
import TaxonomyTable from "src/components/TaxonomyTable";
import { SHORT_LABELS } from "src/lib/categories";
import { CALMING_NAMES, CARS, SPEED, STREET_COLOUR } from "src/lib/taxonomy";
import { WALK_MIN } from "src/lib/walk";
import styles from "./Guide.module.css";

/**
 * The mapping guide for volunteers, in Catalan. The prose is written here;
 * every table comes from src/lib/taxonomy.ts, the same data the map uses.
 */
export default function Guide() {
  return (
    <div className={styles.page}>
      <SiteNav current="guide" />
      <h1>Guia per cartografiar l'entorn escolar a OSM</h1>

      <h2>Per què i com</h2>
      <p>
        Volem mesurar si l'Ajuntament avança cap a <strong>menys cotxes</strong> i{" "}
        <strong>velocitats més baixes de debò</strong> (pel disseny del carrer, no pel senyal) a l'entorn de cada
        escola. El mapa ho calcula a partir d'OpenStreetMap (OSM), així que el que no hi és cartografiat no compta.
      </p>
      <ul>
        <li>
          <strong>On:</strong> tots els carrers a {WALK_MIN} minuts a peu de l'escola (l'àrea que dibuixa el mapa).
        </li>
        <li>
          <strong>Amb què:</strong> <a href="https://streetcomplete.app">StreetComplete</a> al mòbil, sobre el terreny,
          o l'editor iD a <a href="https://www.openstreetmap.org">openstreetmap.org</a> (botó «Edita»), a casa. Cal un
          compte d'OSM.
        </li>
        <li>
          <strong>Com:</strong> recorreu cada carrer, situeu-lo en els dos eixos de sota i poseu-hi les etiquetes que hi
          falten.
        </li>
      </ul>

      <h2>Eix 1. {CARS.question}</h2>
      <p>Mireu el senyal de l'entrada del carrer i si hi ha pilones o jardineres que el tanquin.</p>
      <TaxonomyTable axis={CARS} />
      <p>
        <code>motor_vehicle</code> mana sobre <code>vehicle</code>, i aquest sobre <code>access</code>. Si el carrer és
        de prioritat per a vianants (senyal S-28), poseu-hi també <code>highway=living_street</code>. Si la restricció
        només val en hores d'entrada i sortida, deixeu el tipus de carrer i afegiu l'horari:{" "}
        <code>motor_vehicle:conditional=no @ (Mo-Fr 08:45-09:15,16:15-16:45)</code> (el mapa encara no ho llegeix).
      </p>

      <h2>Eix 2. {SPEED.question}</h2>
      <p>No compta el senyal de velocitat, sinó el que obliga el cotxe a frenar.</p>
      <TaxonomyTable axis={SPEED} />
      <p>
        Valors de <code>traffic_calming</code>, cadascun com a punt al carrer on és:
      </p>
      <ul>
        {Object.entries(CALMING_NAMES).map(([value, name]) => (
          <li key={value}>
            <code>{value}</code>: {name}
          </li>
        ))}
      </ul>

      <h2>Del carrer al color</h2>
      <p>El color de la calçada al mapa surt de la combinació dels dos eixos. Les voreres sempre són grogues.</p>
      <table className={styles.matrix}>
        <thead>
          <tr>
            <th />
            {SPEED.levels.map((v) => (
              <th key={v.id} scope="col">
                {v.id} {v.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {CARS.levels.map((c) => (
            <tr key={c.id}>
              <th scope="row">
                {c.id} {c.name}
              </th>
              {SPEED.levels.map((v) => {
                const colour = STREET_COLOUR[c.id][v.id];
                return (
                  <td key={v.id} className={styles[colour]}>
                    {SHORT_LABELS[colour]}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Bones pràctiques</h2>
      <ul>
        <li>
          <strong>Només el que heu vist.</strong> Font: la vostra visita o fotos de{" "}
          <a href="https://www.mapillary.com">Mapillary</a>. Google Street View no es pot fer servir per editar OSM.
        </li>
        <li>
          <strong>Un comentari clar per canvi</strong>, en català: «Entorn escola Pi d'en Xandri: pas elevat i
          jardineres al c. Joan Oliver».
        </li>
        <li>
          <strong>Talleu el carrer</strong> (iD: botó «Divideix» sobre el node) quan el canvi només afecta un tram.
        </li>
        <li>
          <strong>No esborreu</strong> el que no entengueu: deixeu-hi una nota d'OSM («Afegeix una nota»).
        </li>
        <li>
          <strong>Apunteu escola i data</strong>: el mapa fa servir instantànies d'OSM datades, i els canvis tarden un
          dia a arribar-hi.
        </li>
      </ul>
    </div>
  );
}
