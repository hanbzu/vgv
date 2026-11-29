import { useCallback, useMemo, useRef } from "react";
import { Button } from "@base-ui/react/button";
import { useAtom } from "jotai";
import AreaTreemap from "src/components/AreaTreemap";
import ColourMap from "src/components/ColourMap";
import ExportBar from "src/components/ExportBar";
import PlacePicker from "src/components/PlacePicker";
import SchoolRanking from "src/components/SchoolRanking";
import SiteNav from "src/components/SiteNav";
import { slug } from "src/lib/download";
import { WALK_BUFFER } from "src/lib/pipeline";
import { PLACES } from "src/lib/places";
import { splitShared } from "src/lib/stats";
import { WALK_KMH, WALK_METRES, WALK_MIN } from "src/lib/walk";
import { placeAtom } from "src/store";
import { useColourMap } from "src/useColourMap";
import { useRanking } from "src/useRanking";
import styles from "./App.module.css";

/** Root component: the ranking of all schools, then one school's map, treemap and downloads */
export default function App() {
  const [place, setPlace] = useAtom(placeAtom);
  const ranking = useRanking();
  const schools = useMemo(
    () => ranking.schools.map(({ place: p, stats }) => ({ id: p.id, name: p.name, stats })),
    [ranking.schools],
  );
  /** Shows the school whose bar was clicked */
  const pick = useCallback(
    (id: string) => {
      const next = PLACES.find((p) => p.id === id);
      if (next) setPlace(next);
    },
    [setPlace],
  );
  const { data, error, isValidating, mutate } = useColourMap();
  const loading = isValidating && !data;
  const svgRef = useRef<SVGSVGElement>(null);
  const title = `${place.name} · ${WALK_MIN} minuts a peu`;

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <SiteNav current="map" />
        <h1 className={styles.title}>
          <span className={styles.r}>Vermell</span> <span className={styles.y}>Groc</span>{" "}
          <span className={styles.g}>Verd</span>
        </h1>
        <p className={styles.subtitle}>
          A qui donem l'espai públic? Lectura de quatre colors de Christopher Alexander.
        </p>
      </header>

      <section className={styles.ranking}>
        <h2 className={styles.heading}>Les {PLACES.length} escoles</h2>
        <p className={styles.note}>
          Llargada: hectàrees a {WALK_MIN} minuts a peu de cada escola. Colors: a qui es dona aquest terreny (la zona de
          convivència, meitat i meitat). Feu clic en una barra per veure'n el mapa.
          {!ranking.done && ` Calculant… ${ranking.schools.length} de ${PLACES.length}.`}
          {ranking.failed.length > 0 && ` No s'han pogut calcular: ${ranking.failed.join(", ")}.`}
        </p>
        {schools.length > 0 && <SchoolRanking schools={schools} currentId={place.id} onPick={pick} />}
      </section>

      <PlacePicker />

      <main className={styles.main}>
        <section className={styles.mapCol}>
          {loading && <p className={styles.status}>Descarregant dades d'OpenStreetMap i calculant el mapa…</p>}
          {error && !loading && (
            <div className={styles.failure}>
              <pre className={styles.error}>{String(error.message ?? error)}</pre>
              <Button className={styles.retry} onClick={() => mutate()}>
                Torna-ho a provar
              </Button>
            </div>
          )}
          {data && <ColourMap ref={svgRef} layers={data.layers} area={data.area} title={title} />}
        </section>

        {data && (
          <aside className={styles.side}>
            <AreaTreemap rows={splitShared(data.stats)} />
            <ExportBar result={data} svgRef={svgRef} basename={`vgv-${slug(place.name)}-${WALK_MIN}min`} />
            <p className={styles.note}>
              Dades © col·laboradors d'OpenStreetMap (ODbL) i Direcció General del Cadastre.{" "}
              {"snapshot" in data.osm
                ? `Dades d'OSM del ${new Date(data.osm.snapshot).toLocaleDateString("ca")} (Geofabrik).`
                : "Dades d'OSM consultades ara (Overpass)."}{" "}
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
              compten com a estructures, amb els edificis. El terreny que cap element d'OSM no reclama es compta com a
              privat: sobretot patis i jardins, però també solars i, fora del nucli, camps sense cartografiar.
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
