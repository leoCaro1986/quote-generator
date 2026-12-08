import globalCss from "../styles/global.css?inline";
import sheetCss from "../features/document/CuentaDeCobroSheet.css?inline";

/**
 * Builds a standalone HTML document (real DOM of the current sheet + inlined
 * CSS + web fonts) so it can be printed to PDF by the headless browser.
 */
export function buildDocumentHtml(): string {
  const sheet = document.querySelector(".sheet");
  if (!sheet) throw new Error("No hay documento para exportar.");

  return `<!doctype html><html lang="es"><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>${globalCss}
${sheetCss}</style></head><body>${sheet.outerHTML}</body></html>`;
}
