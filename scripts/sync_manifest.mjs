import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const registryPath = path.join(repoRoot, "registry.json");
const prototypesDir = path.join(repoRoot, "prototypes");
const manifestPath = path.join(prototypesDir, "manifest.json");

export function syncManifest() {
  const raw = fs.readFileSync(registryPath, "utf8");
  const registry = JSON.parse(raw);
  const items = Array.isArray(registry.items) ? registry.items : [];

  const prototypes = [];
  for (const item of items) {
    if (!item || !item.id) continue;
    if (item.status === "dropped" || item.status === "store_ready") continue;
    if (item.status === "promoted" && item.hubRegistered === true) continue;
    const indexHtml = path.join(prototypesDir, item.id, "index.html");
    if (!fs.existsSync(indexHtml)) continue;

    const stat = fs.statSync(indexHtml);
    prototypes.push({
      id: item.id,
      title: item.title || item.id,
      platform: item.platform || "",
      genre: item.genre || "",
      summary: item.summary || "",
      grade: item.grade || "",
      score: item.scores?.total ?? null,
      steamTarget: item.steamTarget === true,
      steamCandidate: item.steamCandidate === true,
      status: item.status || "proto_ready",
      path: `./${item.id}/`,
      updatedAt: stat.mtime.toISOString(),
      promotedWorker: item.promotedWorker || null,
      hubUrl: item.hubUrl || null,
    });
  }

  const manifest = {
    updatedAt: new Date().toISOString(),
    count: prototypes.length,
    prototypes,
  };

  fs.mkdirSync(prototypesDir, { recursive: true });
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");
  return manifest;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const manifest = syncManifest();
  console.log(`Synced ${manifest.count} prototype(s) to prototypes/manifest.json`);
}
