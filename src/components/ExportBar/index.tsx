import type { RefObject } from "react";
import { Button } from "@base-ui/react/button";
import { downloadText, standaloneSvg } from "src/lib/download";
import type { MapResult } from "src/lib/pipeline";
import { toCsv } from "src/lib/stats";
import styles from "./index.module.css";

type Props = {
  result: MapResult;
  svgRef: RefObject<SVGSVGElement | null>;
  /** File name without extension, e.g. "vgv-escola-joan-maragall-500m" */
  basename: string;
};

/** Download buttons: the map and its numbers, plus the raw inputs for anyone who wants to check them */
export default function ExportBar({ result, svgRef, basename }: Props) {
  return (
    <div className={styles.bar}>
      <span className={styles.caption}>Descarregar</span>
      <div className={styles.buttons}>
        <Button
          className={styles.button}
          onClick={() =>
            svgRef.current && downloadText(`${basename}.svg`, standaloneSvg(svgRef.current), "image/svg+xml")
          }
        >
          Mapa (SVG)
        </Button>
        <Button
          className={styles.button}
          onClick={() => downloadText(`${basename}.csv`, toCsv(result.stats), "text/csv")}
        >
          Superfícies (CSV)
        </Button>
        <Button
          className={styles.button}
          data-secondary
          onClick={() => downloadText(`${basename}.osm`, result.xml, "application/xml")}
        >
          Dades OSM
        </Button>
        <Button
          className={styles.button}
          data-secondary
          onClick={() =>
            downloadText(`${basename}-carrils.geojson`, JSON.stringify(result.lanes), "application/geo+json")
          }
        >
          Carrils osm2streets
        </Button>
      </div>
    </div>
  );
}
