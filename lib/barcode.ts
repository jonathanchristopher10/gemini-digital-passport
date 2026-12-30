/**
 * Voucher barcodes: Code 128, set C (two digits per symbol), as an SVG.
 * Every handheld scanner reads it, and so does the scanner on /staff.
 */

/** Bar and space widths for symbols 0-105, then the stop symbol. */
const WIDTHS = (
  "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 " +
  "123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 " +
  "232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 " +
  "313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 " +
  "111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 " +
  "111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 " +
  "114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112"
).split(" ");
const START_C = 105;
const STOP = 106;
const QUIET = 10; // blank space each side; scanners need it

export function barcodeSvg(digits: string): string {
  if (!/^(\d\d)+$/.test(digits)) throw new Error("Barcode needs an even number of digits");
  const symbols = [START_C, ...(digits.match(/\d\d/g) ?? []).map(Number)];
  const checksum = symbols.reduce((sum, v, i) => sum + v * Math.max(i, 1), 0) % 103;

  let x = QUIET;
  let path = "";
  for (const symbol of [...symbols, checksum, STOP]) {
    [...WIDTHS[symbol]].forEach((w, i) => {
      if (i % 2 === 0) path += `M${x} 0h${w}v30h-${w}z`;
      x += Number(w);
    });
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x + QUIET} 30" preserveAspectRatio="none" shape-rendering="crispEdges" role="img" aria-label="Barcode ${digits}"><path fill="#000" d="${path}"/></svg>`;
}
