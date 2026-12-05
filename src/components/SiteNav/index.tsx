import styles from "./index.module.css";

type Props = { current: "map" | "report" | "guide" | "peto" };

/** Links between the site's pages: the map, the report, the mapping guide and the petó i adéu page */
export default function SiteNav({ current }: Props) {
  return (
    <nav className={styles.nav}>
      <a href="./" aria-current={current === "map" ? "page" : undefined}>
        Mapa
      </a>
      <a href="./informe.html" aria-current={current === "report" ? "page" : undefined}>
        Informe
      </a>
      <a href="./guia.html" aria-current={current === "guide" ? "page" : undefined}>
        Guia per cartografiar
      </a>
      <a href="./peto-i-adeu.html" aria-current={current === "peto" ? "page" : undefined}>
        Petó i adéu
      </a>
    </nav>
  );
}
