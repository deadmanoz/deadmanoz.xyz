import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { parseArgs } from "node:util";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import type { Root, RootContent } from "hast";
import { getPostBySlug, getPostSlugs, isRoutablePost } from "../src/lib/api";
import { createRenderContext } from "../src/lib/render/context";
import { preserveImageAltLinks } from "../src/lib/render/image-alt";

type Treatment = "cover" | "grayscale" | "light" | "authored";
type Entry = {
  paper: string;
  width: number;
  height: number;
  treatment: Treatment;
  recipe?: number;
  sourceHash: string;
  paperHash: string;
};

// Bump when the automatic raster conversion changes.
const rasterRecipe = 1;
const manifest = path.resolve("src/lib/paper-images.json");
const publicDir = path.resolve("public");

function lockManifest() {
  const lock = manifest + ".lock";
  try {
    writeFileSync(lock, String(process.pid) + "\n", { flag: "wx" });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    throw Error(`Another Paper generation holds ${lock}. If its recorded PID has exited, remove the lock and rerun.`);
  }
  process.on("exit", () => rmSync(lock, { force: true }));
  process.once("SIGINT", () => process.exit(130));
  process.once("SIGTERM", () => process.exit(143));
}

function assetFile(url: string) {
  const file = path.resolve(publicDir, "." + decodeURIComponent(url));
  if (!file.startsWith(publicDir + path.sep)) throw Error(`Image outside public/: ${url}`);
  return file;
}

async function collectImages() {
  const images = new Map<string, "cover" | "grayscale">();
  const parser = remark().use(remarkGfm).use(remarkRehype);
  function add(value: unknown, cover = false) {
    if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return;
    const url = new URL(value, "https://deadmanoz.xyz").pathname;
    if (cover || !images.has(url)) images.set(url, cover ? "cover" : "grayscale");
  }
  function visit(node: Root | RootContent) {
    if (node.type === "element" && node.tagName === "img") add(node.properties.src);
    if ("children" in node) node.children.forEach(visit);
  }
  for (const slug of getPostSlugs()) {
    const post = getPostBySlug(slug, ["slug", "title", "date", "status", "coverImage", "content"]);
    if (!isRoutablePost(post)) continue;
    add(post.coverImage, true);
    const body = preserveImageAltLinks(post.content ?? "", createRenderContext());
    visit(await parser.run(parser.parse(body)));
  }
  return images;
}

function hash(file: string) {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function paperURL(url: string, treatment: Treatment) {
  const ext = path.posix.extname(url);
  if (!ext) throw Error(`Expected a file extension: ${url}`);
  if (treatment !== "authored" && !/\.(png|jpe?g|gif|webp)$/i.test(ext)) {
    return url + "-dc1.png";
  }
  return url.slice(0, -ext.length) + "-dc1" + ext;
}

function rasterFile(file: string, scratch: string) {
  if (!file.toLowerCase().endsWith(".svg")) return file;
  const png = path.join(scratch, path.basename(file) + ".png");
  execFileSync("rsvg-convert", ["-o", png, file], { stdio: ["ignore", "ignore", "inherit"] });
  return png;
}

function render(source: string, destination: string, treatment: Treatment) {
  const args = [source, "-coalesce", "-colorspace", "sRGB", "-background", "white",
    "-alpha", "remove", "-alpha", "off", "-colorspace", "Gray"];
  if (treatment === "cover" || treatment === "light") args.push("-gamma", "1.30");
  if (treatment === "light") args.push("-negate");
  args.push("-depth", "8", "-strip");
  if (path.extname(destination).toLowerCase() === ".png") {
    args.push("-define", "png:color-type=0", "-define", "png:compression-level=9");
  }
  execFileSync("magick", [...args, destination], { stdio: ["ignore", "ignore", "inherit"] });
}

function frames(file: string) {
  // The logical canvas stays constant even when a GIF stores only changed pixels.
  return execFileSync("magick", ["identify", "-ping", "-format", "%W %H %T\n", file], { encoding: "utf8" }).trim();
}

function inspect(source: string, paper: string) {
  const scratch = mkdtempSync(path.join(tmpdir(), "paper-inspect-"));
  try {
    return inspectRaster(rasterFile(source, scratch), rasterFile(paper, scratch));
  } finally {
    rmSync(scratch, {recursive: true, force: true});
  }
}

function inspectRaster(source: string, paper: string) {
  const layout = frames(source);
  if (layout !== frames(paper)) throw Error(`Canvas, frame count or timing differs: ${paper}`);
  const kinds = execFileSync("magick", [paper, "-format", "%[type]\n", "info:"], { encoding: "utf8" });
  if (!kinds.trim().split("\n").every(k => /^(Bilevel|Grayscale)(Alpha)?$/.test(k))) {
    throw Error(`Expected monochrome pixels: ${paper}`);
  }
  const [width, height] = layout.split(" ").map(Number);
  return { width, height };
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      check: { type: "boolean" }, authored: { type: "boolean" },
      light: { type: "boolean" }, reset: { type: "boolean" },
    },
  });
  const modes = [values.authored, values.light, values.reset].filter(Boolean);
  if (modes.length > 1 || (modes.length && (values.check || !positionals.length))) {
    throw Error("Choose one of --authored, --light or --reset and name the original /assets/... image(s).");
  }

  if (!values.check) lockManifest();
  const snapshot = existsSync(manifest) ? readFileSync(manifest, "utf8") : undefined;
  if (values.check && snapshot === undefined) throw Error("Missing Paper image manifest. Run just paper-images.");
  const images = await collectImages();
  const previous: Record<string, Entry> = JSON.parse(snapshot ?? "{}");
  for (const value of positionals) {
    if (!value.startsWith("/") || value.startsWith("//")) throw Error(`Expected a local image URL: ${value}`);
  }
  const selected = positionals.length
    ? [...new Set(positionals.map(value => new URL(value, "https://deadmanoz.xyz").pathname))].sort()
    : [...images.keys()].sort();
  const next: Record<string, Entry> = positionals.length ? { ...previous } : {};
  const problems: string[] = [];
  const targets = new Set<string>();
  for (const url of selected) {
    const old = previous[url];
    const standard = images.get(url);
    if (!standard) throw Error(`No routable post references ${url}`);
    let treatment: Treatment = standard;
    const suppliedVector = !old && !values.reset && url.toLowerCase().endsWith(".svg") &&
      existsSync(assetFile(paperURL(url, "authored")));
    if (values.authored) treatment = "authored";
    else if (values.light) treatment = "light";
    else if (suppliedVector) treatment = "authored";
    else if (!values.reset && (old?.treatment === "light" || old?.treatment === "authored")) treatment = old.treatment;
    const paper = paperURL(url, treatment);
    if (images.has(paper) || targets.has(paper)) throw Error(`Variant path collision: ${paper}`);
    targets.add(paper);
    const source = assetFile(url);
    const output = assetFile(paper);
    const sourceHash = hash(source);
    const existingHash = existsSync(output) ? hash(output) : undefined;
    if (old && old.treatment === treatment && old.paper === paper && old.sourceHash === sourceHash && old.paperHash === existingHash &&
        (treatment === "authored" || old.recipe === rasterRecipe)) {
      next[url] = old;
      continue;
    }
    if (values.check) {
      problems.push(`${url}: missing or outdated Paper variant`);
      continue;
    }
    if (treatment === "authored") {
      if (!existingHash || (old && !values.authored)) {
        throw Error(`Export the updated diagram to ${paper}, then run just paper-images --authored ${url}`);
      }
      next[url] = { paper, ...inspect(source, output), treatment, sourceHash, paperHash: existingHash };
    } else {
      const temp = mkdtempSync(path.join(path.dirname(output), ".paper-"));
      try {
        const candidate = path.join(temp, path.basename(output));
        render(rasterFile(source, temp), candidate, treatment);
        const paperHash = hash(candidate);
        if (existingHash && !old && existingHash !== paperHash && !modes.length) {
          // A new, matching sibling supplied with the original is an authored
          // export. A previous interrupted automatic render equals candidate.
          next[url] = { paper, ...inspect(source, output), treatment: "authored", sourceHash, paperHash: existingHash };
          continue;
        }
        if (existingHash && existingHash !== old?.paperHash && existingHash !== paperHash && !modes.length) {
          throw Error(`Preserved a custom sibling at ${paper}. Use --authored ${url} to register it or --reset ${url} to regenerate it.`);
        }
        next[url] = { paper, ...inspect(source, candidate), treatment, recipe: rasterRecipe, sourceHash, paperHash };
        renameSync(candidate, output);
      } finally {
        rmSync(temp, {recursive: true, force: true});
      }
    }
  }
  for (const url of Object.keys(previous)) {
    if (values.check && !positionals.length && !images.has(url)) problems.push(`${url}: no post references this manifest entry`);
  }
  if (problems.length) throw Error(problems.join("\n") + "\nRun just paper-images.");
  const sorted = Object.fromEntries(Object.keys(next).sort().map(url => [url, next[url]]));
  const serialized = JSON.stringify(sorted, null, 2) + "\n";
  if (!values.check && serialized !== snapshot) {
    const temp = mkdtempSync(path.join(path.dirname(manifest), ".paper-"));
    try {
      writeFileSync(path.join(temp, "manifest"), serialized);
      renameSync(path.join(temp, "manifest"), manifest);
    } finally {
      rmSync(temp, {recursive: true, force: true});
    }
  }
  console.log(`Verified Paper variants for ${selected.length} local image(s).`);
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
