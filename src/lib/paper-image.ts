import { SITE_URL } from "./constants";
import manifest from "./paper-images.json";

const images: Readonly<Record<string, { paper: string; width: number; height: number }>> = manifest;

export function paperImageFor(src: string) {
  if (!src.startsWith("/") || src.startsWith("//")) return undefined;

  const url = new URL(src, SITE_URL);
  const entry = images[url.pathname];
  if (url.origin !== SITE_URL || !entry) return undefined;
  return { src: entry.paper + url.search + url.hash, width: entry.width, height: entry.height };
}
