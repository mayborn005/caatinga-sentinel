import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { ArtifactResolver } from "./artifacts.js";
import { EventStore } from "./store.js";
import { PaymentOrchestrator } from "./payments.js";

const resolver = new ArtifactResolver();
const store = new EventStore({ persistencePath: process.env.SENTINEL_STATE_FILE ?? "./.data/sentinel-state.json" });
const payments = new PaymentOrchestrator();

function json(response, status, body) {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  response.end(JSON.stringify(body));
}

function html(response, body) {
  response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  response.end(body);
}

const dashboardPath = fileURLToPath(new URL("./public/index.html", import.meta.url));

export const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? "/", "http://localhost");
    if (request.method === "GET" && url.pathname === "/") {
      return html(response, await readFile(dashboardPath, "utf8"));
    }
    if (request.method === "GET" && (url.pathname === "/health" || url.pathname === "/api/health")) {
      return json(response, 200, { ok: true, indexedEvents: store.count(), metrics: store.summary() });
    }
    if (request.method === "GET" && (url.pathname === "/deployments/current" || url.pathname === "/api/deployments/current")) {
      return json(response, 200, await resolver.snapshot());
    }
    if (request.method === "GET" && url.pathname === "/api/deployments/history") {
      return json(response, 200, await resolver.history());
    }
    if (request.method === "GET" && (url.pathname === "/events" || url.pathname === "/api/events")) {
      const limit = Number(url.searchParams.get("limit") ?? "100");
      return json(response, 200, { events: store.list(Number.isFinite(limit) ? limit : 100) });
    }
    if (request.method === "GET" && url.pathname === "/api/metrics") {
      return json(response, 200, store.summary());
    }
    if (request.method === "GET" && url.pathname === "/api/payments") {
      return json(response, 200, { payments: payments.list(), summary: payments.summary() });
    }
    if (request.method === "POST" && url.pathname === "/api/demo/payment") {
      return json(response, 202, { ok: true, payment: payments.simulateDemo(), summary: payments.summary() });
    }
    if (request.method === "POST" && url.pathname === "/api/demo/seed") {
      const deployment = await resolver.snapshot();
      store.seedDemo(deployment.contractId);
      return json(response, 202, { ok: true, message: "Demo events replayed", metrics: store.summary() });
    }
    if (request.method === "POST" && url.pathname === "/api/demo/failure") {
      store.recordFailure("Soroban RPC timeout detected");
      store.recordRetry("Retry 1/5 scheduled after RPC timeout");
      return json(response, 202, { ok: true, message: "Failure and retry recorded", metrics: store.summary() });
    }
    return json(response, 404, { error: "not_found" });
  } catch (error) {
    return json(response, 500, { error: "internal_error", message: error instanceof Error ? error.message : "unknown" });
  }
});

export { resolver, store };
