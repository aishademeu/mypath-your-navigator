import process from "node:process";

const base = process.env.BASE_URL;
if (!base) {
  console.error("Set BASE_URL to a staging or Preview deployment. This script never targets production by default.");
  process.exit(2);
}
const url = new URL(base);
if (!["http:", "https:"].includes(url.protocol)) throw new Error("BASE_URL must use HTTP or HTTPS");
const requests = Math.min(1000, Math.max(1, Number(process.env.LOAD_REQUESTS || 60)));
const concurrency = Math.min(10, Math.max(1, Number(process.env.LOAD_CONCURRENCY || 5)));
const paths = ["/", "/privacy", "/terms"];
const results = [];
let next = 0;

async function worker() {
  while (next < requests) {
    const index = next++;
    const path = paths[index % paths.length];
    const started = performance.now();
    try {
      const response = await fetch(new URL(path, url), { redirect: "manual", signal: AbortSignal.timeout(10000) });
      results.push({ path, status: response.status, ms: performance.now() - started });
      await response.body?.cancel();
    } catch (error) {
      results.push({ path, status: 0, ms: performance.now() - started, error: error instanceof Error ? error.message : "request failed" });
    }
  }
}

await Promise.all(Array.from({ length: concurrency }, worker));
const ok = results.filter((item) => item.status >= 200 && item.status < 400).length;
const sorted = results.map((item) => item.ms).sort((a, b) => a - b);
const percentile = (p) => sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * p) - 1)] ?? 0;
const summary = {
  base: url.origin,
  requests: results.length,
  concurrency,
  successful: ok,
  failed: results.length - ok,
  p50_ms: Math.round(percentile(0.5)),
  p95_ms: Math.round(percentile(0.95)),
  max_ms: Math.round(sorted.at(-1) ?? 0),
};
console.log(JSON.stringify(summary, null, 2));
if (ok !== results.length) process.exitCode = 1;
