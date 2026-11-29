import SiteNav from "src/components/SiteNav";
import TaxonomyTable from "src/components/TaxonomyTable";
import { SHORT_LABELS } from "src/lib/categories";
import { ACCESS, CALMING_NAMES, CARS, GROUND, OPEN_GROUND_COLOUR, SPEED, STREET_COLOUR } from "src/lib/taxonomy";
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

      <p>El mapa es calcula a partir d'OpenStreetMap (OSM), així que el que no hi és cartografiat no compta.</p>
      <ul>
        <li>
          <strong>On:</strong> tots els carrers a {WALK_MIN} minuts a peu de l'escola (l'àrea que dibuixa el mapa).
        </li>
        <li>
          <strong>Amb què:</strong> l'editor iD a <a href="https://www.openstreetmap.org">openstreetmap.org</a> (botó
          «Edita»), a casa, amb les notes i fotos preses sobre el terreny. Al mòbil Android,{" "}
          <a href="https://vespucci.io">Vespucci</a> fa el mateix al carrer. Cal un compte d'OSM.
        </li>
        <li>
          <strong>I StreetComplete?</strong> <a href="https://streetcomplete.app">StreetComplete</a> només serveix per a
          l'aparcament al carrer (la seva capa d'aparcament). Les etiquetes dels dos eixos (accés, tipus de carrer,
          elements que frenen) no les pot posar.
        </li>
        <li>
          <strong>Com:</strong> recorreu cada carrer, situeu-lo en els dos eixos de sota, apunteu on s'hi aparca i
          poseu-hi les etiquetes que hi falten.
        </li>
      </ul>

      <h2>Eix 1. {CARS.question}</h2>
      <p>Mireu el senyal de l'entrada del carrer i si hi ha pilones o jardineres que el tanquin.</p>
      <TaxonomyTable axis={CARS} />
      <p>
        <code>motor_vehicle</code> mana sobre <code>vehicle</code>, i aquest sobre <code>access</code>. Zona de vianants
        o carrer residencial? Mireu el senyal:
      </p>
      <ul>
        <li>
          <strong>Disc vermell de pas prohibit, amb excepcions</strong> («Àrea de vianants»):{" "}
          <code>highway=pedestrian</code>. Si hi poden entrar els autoritzats (veïns, càmera de matrícules), afegiu{" "}
          <code>motor_vehicle=permit</code>; si només s'hi entra per anar a un aparcament o gual,{" "}
          <code>motor_vehicle=destination</code>.
        </li>
        <li>
          <strong>Senyal blau S-28</strong> (carrer residencial: casa, persones jugant i un cotxe): hi pot entrar
          qualsevol cotxe, però a pas de persona. Poseu-hi <code>highway=living_street</code>.
        </li>
      </ul>
      <p>
        Els horaris del senyal també s'apunten, encara que el mapa encara no els llegeixi. Una restricció que només val
        en hores d'entrada i sortida de l'escola: deixeu el tipus de carrer i afegiu{" "}
        <code>motor_vehicle:conditional=no @ (Mo-Fr 08:45-09:15,16:15-16:45)</code>. Càrrega i descàrrega en una zona de
        vianants: <code>motor_vehicle:conditional=delivery @ (07:00-10:30,14:00-16:30,20:30-22:00)</code>.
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

      <h2>Aparcament al carrer</h2>
      <p>
        L'aparcament és espai per a cotxes (vermell), i a Sant Cugat gairebé mai no està cartografiat. Quan un carrer
        normal no en diu res, el mapa suposa que s'hi aparca en fila a banda i banda. Si no és així, el vermell surt
        malament: cal dir-ho a OSM, també quan no s'hi pot aparcar.
      </p>
      <ul>
        <li>
          <code>parking:left</code>, <code>parking:right</code> o <code>parking:both</code> (costat segons el sentit en
          què està dibuixat el carrer): <code>lane</code> (a la calçada), <code>street_side</code> (en una franja al
          costat), <code>on_kerb</code> o <code>half_on_kerb</code> (damunt la vorera, del tot o a mitges) o{" "}
          <code>no</code>.
        </li>
        <li>
          <code>parking:&lt;costat&gt;:orientation</code>: <code>parallel</code> (en fila), <code>diagonal</code> (en
          diagonal) o <code>perpendicular</code> (en bateria).
        </li>
      </ul>
      <p>
        És la feina on StreetComplete va millor: la capa d'aparcament us deixa marcar cada costat del carrer amb un toc.
      </p>

      <h2>Espais que no són carrer</h2>
      <p>
        Places, parcs, parcs infantils, gespes i camps es miren amb dues preguntes més: si s'hi pot entrar i estar-s'hi,
        i si el terra és viu. D'aquí surten les dues coses que mesurem: quant espai cívic hi ha per caminar i
        estar-s'hi, i quant verd s'hi pot fer servir de debò.
      </p>

      <h3>Eix A. {ACCESS.question}</h3>
      <TaxonomyTable axis={ACCESS} />
      <p>
        <strong>Centres de rotonda i mitjanes:</strong> si no s'hi pot entrar, afegiu <code>access=no</code> a l'àrea
        (per exemple, a la gespa amb <code>landuse=grass</code>). Un parc amb tanca i horari porta{" "}
        <code>opening_hours</code>, copiat del cartell de la porta.
      </p>

      <h3>Eix T. {GROUND.question}</h3>
      <TaxonomyTable axis={GROUND} />
      <p>
        Els camins d'un parc ja hi són com a <code>highway=footway</code> i compten com a groc; el parc mateix compta
        com a terra viva.
      </p>

      <h3>De l'espai al color</h3>
      <table className={styles.matrix}>
        <thead>
          <tr>
            <th />
            {GROUND.levels.map((g) => (
              <th key={g.id} scope="col">
                {g.id} {g.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ACCESS.levels.map((a) => (
            <tr key={a.id}>
              <th scope="row">
                {a.id} {a.name}
              </th>
              {GROUND.levels.map((g) => {
                const colour = OPEN_GROUND_COLOUR[a.id][g.id];
                return (
                  <td key={g.id} className={styles[colour]}>
                    {SHORT_LABELS[colour]}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        El terreny que cap element d'OSM no descriu compta com a no accessible si és dins d'una illa del Cadastre
        (patis, jardins i solars privats). Una plaça o un parc públic dins d'una illa que no sigui a OSM també sortiria
        gris: cal dibuixar-lo. Fora de les illes, el terreny sense descriure surt a ratlles grises, <em>Sense dades</em>
        .
      </p>

      <h2>Bones pràctiques en editar OSM</h2>
      <ul>
        <li>
          <strong>Només el que heu vist</strong>, anant-hi o mirant imatges de carrer de les que ofereix l'editor iD
          (Mapillary, Panoramax). Google Street View no: la seva llicència no ho permet. El web de l'Ajuntament sí que
          serveix per a horaris i normes. L'edició es fa sempre a OSM.
        </li>
        <li>
          <strong>Un comentari clar per canvi</strong>, «Entorn escola Pi d'en Xandri: pas elevat i jardineres al c.
          Joan Oliver».
        </li>
        <li>
          <strong>Talleu el carrer</strong> quan el canvi només afecta un tram. A iD: cliqueu el node d'un extrem (si no
          n'hi ha, feu doble clic a la línia per crear-lo) i premeu <kbd>X</kbd> («Divideix»); si hi arriben diversos
          carrers, trieu quin. Feu el mateix a l'altre extrem, seleccioneu només el tram del mig i canvieu-ne les
          etiquetes. Les relacions (línies de bus) es conserven soles.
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
