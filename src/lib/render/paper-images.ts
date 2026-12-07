import { paperImageFor } from "../paper-image";

/** Apply theme alternatives after figure numbering, so each caption and anchor occurs once. */
export function addPaperImages(html: string): string {
  return html.replace(/<img src="([^"]+)"((?:[^">]|"[^"]*")*)>/g, (img, src: string, attributes: string) => {
    const paper = paperImageFor(src.replace(/&#x26;|&amp;/gi, "&"));
    if (!paper) return img;

    // src and attributes come from the HTML serializer. Keep alt and title
    // identical in both themes, and reserve space before lazy images load.
    const paperSrc = paper.src.replace(/&/g, "&amp;");
    const size = `width="${paper.width}" height="${paper.height}" loading="lazy"`;
    return `<img src="${src}" data-paper-src="${paperSrc}" ${size}${attributes}>` +
      `<img src="${paperSrc}" data-original-src="${src}" ${size}${attributes}>`;
  });
}
