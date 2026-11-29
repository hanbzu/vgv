import { useCallback, useMemo, useRef } from "react";
import { useAtom } from "jotai";
import ChangeList from "src/components/ChangeList";
import ScenarioToggle from "src/components/ScenarioToggle";
import AreaTreemap from "src/components/AreaTreemap";
import ColourMap from "src/components/ColourMap";
import ExportBar from "src/components/ExportBar";
import PlacePicker from "src/components/PlacePicker";
import ProgressBars from "src/components/ProgressBars";
import SchoolRanking from "src/components/SchoolRanking";
import SiteNav from "src/components/SiteNav";
import { slug } from "src/lib/download";
import { PLACES } from "src/lib/places";
import { splitShared, statRows } from "src/lib/stats";
import { availableScenarios, SCENARIOS } from "src/lib/scenarios";
import { TAXONOMY_VERSION } from "src/lib/taxonomy";
import { WALK_BUFFER, WALK_KMH, WALK_METRES, WALK_MIN } from "src/lib/walk";
import { placeAtom, scenarioAtom } from "src/store";
import { useColourMap, useReport, useStatsLog } from "src/useResults";
import styles from "./App.module.css";

/** Root component: the ranking of all schools, then one school's map, treemap and downloads */
export default function App() {
  const [place, setPlace] = useAtom(placeAtom);
  const { data: log } = useStatsLog();
  // The ranking shows the latest month of the log
  const latest = log ? Object.keys(log.months).sort().at(-1) : undefined;
  const schools = useMemo(
    () =>
      latest
        ? PLACES.flatMap((p) => {
            const entry = log!.months[latest].schools[p.id];
            return entry ? [{ id: p.id, name: p.name, stats: statRows(entry.m2) }] : [];
          })
        : [],
    [log, latest],
  );
  /** Shows the school whose bar was clicked */
  const pick = useCallback(
    (id: string) => {
      const next = PLACES.find((p) => p.id === id);
      if (next) setPlace(next);
    },
    [setPlace],
  );
  const [chosen, setScenario] = useAtom(scenarioAtom);
  // Today's map lists the school's changes, which say which scenarios exist
  const today = useColourMap("ara");
  const available = availableScenarios(today.data?.changes ?? []);
  const scenario = available.includes(chosen) ? chosen : "ara";
  const { data, error, isLoading } = useColourMap(scenario);
  const { data: report } = useReport();
  const reportSchool = report?.schools.find((s) => s.id === place.id);
  const svgRef = useRef<SVGSVGElement>(null);
  const scenarioName = SCENARIOS.find((s) => s.id === scenario)!.name;
  const title = `${place.name} · ${WALK_MIN} minuts a peu${scenario === "ara" ? "" : ` · ${scenarioName}`}`;

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <SiteNav current="map" />
        <h1 className={styles.title}>
          <span className={styles.r}>Vermell</span> <span className={styles.y}>Groc</span>{" "}
          <span className={styles.g}>Verd</span>
        </h1>
      </header>

      <section className={styles.ranking}>
        <h2 className={styles.heading}>Escoles analitzades</h2>
        <p className={styles.note}>
          La barra és l'espai públic a {WALK_MIN} minuts a peu de cada escola, en hectàrees, repartit entre cotxes,
          persones i verd (la zona de convivència, meitat i meitat); els percentatges són sobre aquest espai públic. Les
          escoles van ordenades per les hectàrees per a cotxes, de menys a més: com més vermell, pitjor. La línia fina
          acaba en un punt a la superfície total que s'abasta caminant, pública o no: el que queda entre la barra i el
          punt són edificis, terrenys tancats i terreny sense dades. Feu clic en una barra per veure'n el mapa.
          {latest && ` Dades de ${latest}.`}
        </p>
        {schools.length > 0 && <SchoolRanking schools={schools} currentId={place.id} onPick={pick} />}
      </section>

      <PlacePicker>
        <ScenarioToggle value={scenario} available={available} onChange={setScenario} />
      </PlacePicker>

      <main className={styles.main}>
        <section className={styles.mapCol}>
          {isLoading && <p className={styles.status}>Carregant el mapa…</p>}
          {error && <pre className={styles.error}>{String(error.message ?? error)}</pre>}
          {data && <ColourMap ref={svgRef} layers={data.layers} area={data.area} title={title} />}
        </section>

        {data && (
          <aside className={styles.side}>
            <AreaTreemap rows={splitShared(data.stats)} />
            {report && reportSchool && (
              <ProgressBars school={reportSchool} startMonth={report.startMonth} month={report.month} />
            )}
            <ChangeList changes={data.changes} scenario={scenario} school={place.id} />
            <ExportBar
              result={data}
              svgRef={svgRef}
              basename={`vgv-${slug(place.name)}-${WALK_MIN}min${scenario === "ara" ? "" : `-${scenario}`}`}
            />
            <p className={styles.note}>
              Dades © col·laboradors d'OpenStreetMap (ODbL) i Direcció General del Cadastre. Dades d'OSM del{" "}
              {new Date(data.osmDate).toLocaleDateString("ca")} (Geofabrik)
              {data.catastroDate && `, del Cadastre del ${new Date(data.catastroDate).toLocaleDateString("ca")}`}.
              Taxonomia v{data.taxonomyVersion}
              {data.taxonomyVersion !== TAXONOMY_VERSION && ` (aquesta pàgina ja fa servir la v${TAXONOMY_VERSION})`}.
              Geometria dels carrers: osm2streets. {data.pieceCount.streets} peces de carrer, {data.pieceCount.areas}{" "}
              d'àrees
              {"count" in data.blocks ? `, ${data.blocks.count} illes del Cadastre.` : "."}
            </p>
            <p className={styles.note}>
              Àrea: el que s'abasta caminant {WALK_MIN} minuts des de l'escola ({WALK_METRES} m a{" "}
              {String(WALK_KMH).replace(".", ",")} km/h) pels carrers i camins d'OSM, més {WALK_BUFFER} m a banda i
              banda; les illes envoltades de carrers abastats hi compten senceres.
            </p>
            <p className={styles.note}>
              Suposicions: on OSM no diu res de l'aparcament, se suposa aparcament en línia a banda i banda (
              {data.assumedParking} trams de carrer). L'amplada dels carrils és l'estimada per osm2streets
              {"count" in data.blocks &&
                "; les voreres i els carrers de vianants s'omplen fins a la línia de les illes del Cadastre"}
              . La zona de convivència oberta a tots els cotxes (ratllada al mapa) compta meitat per als cotxes i meitat
              per a les persones; si només hi poden entrar els veïns, compta com a groc. Les vies del tren en superfície
              compten com a no accessibles, amb els edificis, igual que els espais privats o on no es pot entrar
              (centres de rotonda amb access=no). El verd només compta on s'hi pot entrar. El terreny que cap element
              d'OSM no descriu compta com a no accessible si és dins d'una illa del Cadastre (patis, jardins i solars
              privats); fora de les illes surt ratllat en gris, sense dades: sobretot camps i boscos sense cartografiar.
            </p>
            {"error" in data.blocks && (
              <p className={styles.warning}>
                No s'ha pogut consultar el Cadastre ({data.blocks.error}): les voreres tenen l'amplada estimada per
                osm2streets (1,5 m) i els carrers de vianants queden estrets.
              </p>
            )}
          </aside>
        )}
      </main>
    </div>
  );
}
