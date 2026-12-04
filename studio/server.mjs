import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { evaluatePromotionReadiness } from "../scripts/promote_checks.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const registryPath = path.join(repoRoot, "registry.json");
const prototypesDir = path.join(repoRoot, "prototypes");
const studioHtmlPath = path.join(__dirname, "index.html");
const pipelineScriptPath = path.join(repoRoot, "scripts", "pipeline.mjs");

const HOST = process.env.STUDIO_HOST || "127.0.0.1";
const PORT = Number(process.env.STUDIO_PORT || 8787);

const VALID_STATUSES = new Set([
  "idea",
  "reviewed",
  "spec_ready",
  "proto_building",
  "proto_ready",
  "promoting",
  "promoted",
  "store_ready",
  "dropped",
]);
const ALLOWED_DOC_DIRS = ["ideas/", "reviews/", "specs/"];
const ALLOWED_JOBS = new Set([
  "idea",
  "brainstorm",
  "review",
  "spec",
  "proto",
  "revise",
  "promote",
  "publish-hub",
]);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
};

const jobs = new Map();
const jobQueue = [];
let activeJobId = null;
let jobSeq = 1;

function readRegistry() {
  const data = JSON.parse(fs.readFileSync(registryPath, "utf8"));
  if (!Array.isArray(data.items)) data.items = [];
  return data;
}

function writeRegistry(data) {
  data.updatedAt = new Date().toISOString();
  fs.writeFileSync(registryPath, JSON.stringify(data, null, 2) + "\n", "utf8");
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function sendText(res, status, text) {
  res.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(text);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error("Request body too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function enqueueJob({ type, id = null, feedback = "" }) {
  if (!ALLOWED_JOBS.has(type)) {
    throw new Error(`지원하지 않는 작업 유형입니다: ${type}`);
  }
  const jobId = `job-${Date.now()}-${jobSeq++}`;
  const job = {
    jobId,
    type,
    id,
    feedback,
    status: "queued",
    createdAt: new Date().toISOString(),
    startedAt: null,
    finishedAt: null,
    exitCode: null,
    logs: "",
  };
  jobs.set(jobId, job);
  jobQueue.push(jobId);
  processNextJob();
  return job;
}

function appendJobLog(job, chunk) {
  job.logs += chunk;
  if (job.logs.length > 64000) {
    job.logs = job.logs.slice(-48000);
  }
}

function processNextJob() {
  if (activeJobId || jobQueue.length === 0) return;
  const nextId = jobQueue.shift();
  const job = jobs.get(nextId);
  if (!job) return processNextJob();

  activeJobId = nextId;
  job.status = "running";
  job.startedAt = new Date().toISOString();

  const args = [pipelineScriptPath, job.type];
  if (job.id) args.push(job.id);
  if (job.type === "revise" && job.feedback) args.push(job.feedback);

  appendJobLog(job, `$ node scripts/pipeline.mjs ${args.slice(1).join(" ")}\n`);

  const child = spawn(process.execPath, args, {
    cwd: repoRoot,
    env: process.env,
    shell: false,
  });

  child.stdout.on("data", (d) => appendJobLog(job, d.toString()));
  child.stderr.on("data", (d) => appendJobLog(job, d.toString()));
  child.on("error", (err) => {
    appendJobLog(job, `\n[error] ${err.message}\n`);
    job.status = "failed";
    job.exitCode = -1;
    job.finishedAt = new Date().toISOString();
    activeJobId = null;
    processNextJob();
  });
  child.on("close", (code) => {
    job.exitCode = code;
    job.status = code === 0 ? "succeeded" : "failed";
    job.finishedAt = new Date().toISOString();
    activeJobId = null;
    processNextJob();
  });
}

function serveSafeStatic(res, baseDir, relPath) {
  const normalized = path.posix.normalize(relPath).replace(/^\/+/, "");
  if (normalized.includes("..")) {
    return sendText(res, 400, "Bad Request");
  }
  let target = path.resolve(baseDir, normalized || "index.html");
  if (!target.startsWith(baseDir)) {
    return sendText(res, 403, "Forbidden");
  }
  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    target = path.join(target, "index.html");
  }
  if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
    return sendText(res, 404, "Not Found");
  }
  const ext = path.extname(target).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    "Cache-Control": "no-store",
  });
  fs.createReadStream(target).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${HOST}:${PORT}`);
  const pathname = url.pathname;

  try {
    if (req.method === "GET" && pathname === "/") {
      const html = fs.readFileSync(studioHtmlPath, "utf8");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      return res.end(html);
    }

    if (req.method === "GET" && pathname === "/api/state") {
      const registry = readRegistry();
      const recentJobs = Array.from(jobs.values())
        .slice(-20)
        .reverse()
        .map(({ logs, ...meta }) => meta);
      return sendJson(res, 200, {
        repoRoot,
        updatedAt: registry.updatedAt,
        items: registry.items,
        activeJob: activeJobId ? jobs.get(activeJobId) : null,
        queue: jobQueue,
        recentJobs,
      });
    }

    if (req.method === "GET" && pathname === "/api/check-promote") {
      const id = (url.searchParams.get("id") || "").trim();
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
        return sendJson(res, 400, { error: "유효하지 않은 게임 ID입니다." });
      }
      const registry = readRegistry();
      const item = registry.items.find((it) => it.id === id);
      if (!item) return sendJson(res, 404, { error: "Item not found" });
      return sendJson(res, 200, evaluatePromotionReadiness(repoRoot, id, item));
    }

    if (req.method === "GET" && pathname === "/api/doc") {
      const docRel = (url.searchParams.get("path") || "").replace(/\\/g, "/");
      if (!ALLOWED_DOC_DIRS.some((prefix) => docRel.startsWith(prefix)) || docRel.includes("..")) {
        return sendText(res, 400, "허용되지 않은 문서 경로입니다.");
      }
      const absPath = path.resolve(repoRoot, docRel);
      if (!absPath.startsWith(repoRoot) || !fs.existsSync(absPath)) {
        return sendText(res, 404, "문서를 찾을 수 없습니다.");
      }
      return sendJson(res, 200, { path: docRel, content: fs.readFileSync(absPath, "utf8") });
    }

    if (req.method === "POST" && pathname.startsWith("/api/items/")) {
      const id = decodeURIComponent(pathname.slice("/api/items/".length));
      const body = await readJsonBody(req);
      const registry = readRegistry();
      const item = registry.items.find((it) => it.id === id);
      if (!item) return sendJson(res, 404, { error: "Item not found" });

      if (body.status !== undefined) {
        if (!VALID_STATUSES.has(body.status)) {
          return sendJson(res, 400, { error: "Invalid status" });
        }
        item.status = body.status;
      }
      if (typeof body.notes === "string") {
        item.notes = body.notes;
      }
      writeRegistry(registry);
      return sendJson(res, 200, { item });
    }

    if (req.method === "POST" && pathname === "/api/jobs") {
      const body = await readJsonBody(req);
      const job = enqueueJob({
        type: body.type,
        id: body.id || null,
        feedback: typeof body.feedback === "string" ? body.feedback : "",
      });
      return sendJson(res, 202, { job });
    }

    if (req.method === "GET" && pathname.startsWith("/api/jobs/")) {
      const jobId = decodeURIComponent(pathname.slice("/api/jobs/".length));
      const job = jobs.get(jobId);
      if (!job) return sendJson(res, 404, { error: "Job not found" });
      return sendJson(res, 200, { job });
    }

    if (req.method === "GET" && (pathname === "/proto" || pathname.startsWith("/proto/"))) {
      if (pathname === "/proto") {
        res.writeHead(301, { Location: "/proto/" });
        return res.end();
      }
      const tail = pathname.slice("/proto/".length);
      if (tail && !tail.endsWith("/") && !tail.includes(".")) {
        const candidateDir = path.join(prototypesDir, tail);
        if (fs.existsSync(candidateDir) && fs.statSync(candidateDir).isDirectory()) {
          res.writeHead(301, { Location: `/proto/${tail}/` });
          return res.end();
        }
      }
      return serveSafeStatic(res, prototypesDir, tail || "index.html");
    }

    return sendText(res, 404, "Not Found");
  } catch (err) {
    return sendJson(res, 500, { error: err?.message || String(err) });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`NEOBURI Factory Studio listening on http://${HOST}:${PORT}`);
});
