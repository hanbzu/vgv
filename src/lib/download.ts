/** Makes the browser save `text` as a file with the given name */
export function downloadText(filename: string, text: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Serialises an on-screen SVG into a standalone file. The page paints with CSS
 * variables (`fill="var(--color-cat-red)"`), which mean nothing outside it, so
 * each one is replaced by its resolved colour.
 */
export function standaloneSvg(svg: SVGSVGElement): string {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const styles = getComputedStyle(document.documentElement);
  for (const el of clone.querySelectorAll<SVGElement>("[fill^='var('], [stroke^='var(']")) {
    for (const attr of ["fill", "stroke"]) {
      const m = el.getAttribute(attr)?.match(/^var\((--[\w-]+)\)$/);
      if (m) el.setAttribute(attr, styles.getPropertyValue(m[1]).trim());
    }
  }
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.removeAttribute("class");
  // On screen the SVG fills its column; as a file, give it a printable size.
  clone.setAttribute("width", "1000");
  clone.setAttribute("height", "1000");
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + clone.outerHTML;
}

/** A filename-safe version of a place name: "Escola l'Olivera" → "escola-l-olivera" */
export function slug(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
