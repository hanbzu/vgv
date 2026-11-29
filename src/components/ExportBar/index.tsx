import type { RefObject } from "react";
import { Button } from "@base-ui/react/button";
import { downloadText, standaloneSvg } from "src/lib/download";
import type { SchoolResult } from "src/lib/results";
import { toCsv } from "src/lib/stats";
import { resultFile } from "src/useResults";
import styles from "./index.module.css";

type Props = {
  result: SchoolResult;
  svgRef: RefObject<SVGSVGElement | null>;
  /** File name without extension, e.g. "vgv-escola-joan-maragall-500m" */
  basename: string;
};

/** Download buttons: the map and its numbers, plus the raw OSM data and lanes for anyone who wants to check them */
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
        <a
          className={styles.button}
          data-secondary
          href={resultFile(result.id, ".osm.gz")}
          download={`${basename}.osm.gz`}
        >
          Dades OSM
        </a>
        <a
          className={styles.button}
          data-secondary
          href={resultFile(result.id, ".lanes.geojson")}
          download={`${basename}-carrils.geojson`}
        >
          Carrils osm2streets
        </a>
      </div>
    </div>
  );
}
