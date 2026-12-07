import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it } from "vitest";

it("checks source and sibling integrity without rewriting artwork or running a converter", () => {
  const root = mkdtempSync(path.join(tmpdir(), "paper-image-check-"));
  const cli = createRequire(import.meta.url).resolve("tsx/cli");
  const script = path.resolve("scripts/paper-images.ts");
  const check = () => spawnSync(process.execPath, [cli, script, "--check"], {
    cwd: root, encoding: "utf8", env: { ...process.env, PATH: "" },
  });
  try {
    for (const dir of ["_posts", "public/assets", "src/lib"]) mkdirSync(path.join(root, dir), { recursive: true });
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1kAAAAASUVORK5CYII=", "base64");
    const hash = createHash("sha256").update(png).digest("hex");
    const original = "/assets/diagram.png";
    const paper = "/assets/diagram-dc1.png";
    const sourceFile = path.join(root, "public", original);
    const paperFile = path.join(root, "public", paper);
    const manifestFile = path.join(root, "src/lib/paper-images.json");
    const manifest = JSON.stringify({ [original]: { paper, width: 1, height: 1, treatment: "authored", sourceHash: hash, paperHash: hash } });
    writeFileSync(path.join(root, "_posts/example.md"), `---\ntitle: Example\n---\n\n![Diagram](${original})\n`);
    writeFileSync(sourceFile, png);
    writeFileSync(paperFile, png);
    writeFileSync(manifestFile, manifest);
    expect(check().status).toBe(0);

    writeFileSync(sourceFile, Buffer.concat([png, Buffer.from("changed")]));
    const stale = check();
    expect(stale.status).toBe(1);
    expect(stale.stderr).toContain(original);
    expect(readFileSync(paperFile)).toEqual(png);

    writeFileSync(sourceFile, png);
    rmSync(paperFile);
    expect(check().status).toBe(1);
    expect(readFileSync(manifestFile, "utf8")).toBe(manifest);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}, 20_000);
