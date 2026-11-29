import styles from "./index.module.css";

type Props = { current: "map" | "guide" };

/** Links between the site's two pages: the map and the mapping guide */
export default function SiteNav({ current }: Props) {
  return (
    <nav className={styles.nav}>
      <a href="./" aria-current={current === "map" ? "page" : undefined}>
        Mapa
      </a>
      <a href="./guia.html" aria-current={current === "guide" ? "page" : undefined}>
        Guia per cartografiar
      </a>
    </nav>
  );
}
