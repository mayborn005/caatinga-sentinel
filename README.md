# Caatinga Sentinel

Caatinga Sentinel is an upgrade-resilient Soroban backend for bounty automation. It resolves the active contract deployment from `caatinga.artifacts.json`, exposes deployment and event endpoints, and will grow into a retry-safe event indexer and reconciliation worker.

## Quick start

```bash
npm install
npm test
npm run build
npm run dev
cargo test --workspace
```

Then open `http://localhost:8787` for the Sentinel control room, or query the API directly:

```text
GET http://localhost:8787/health
GET http://localhost:8787/deployments/current
GET http://localhost:8787/events
```

The dashboard includes an artifact/deployment lifecycle view, active contract identity, live Soroban RPC event stream, reliability score, activity timeline, a replay-safe demo event stream, and an RPC fault simulation. The simulation endpoints are local-only demonstration tools; the indexer uses the active contract ID from Caatinga artifacts.

## Current status

The first end-to-end milestone is complete: Sentinel resolves a real testnet deployment, ingests live Soroban events, watches artifact changes, survives an in-place contract upgrade without a restart, and persists its event journal and RPC cursor to `.data/sentinel-state.json`. The next hardening milestones are PostgreSQL persistence, durable job queues, authenticated operator actions, and deployment hosting.

The artifact file starts with no deployment, so the dashboard can run before testnet setup. After the first `ctg deploy` run, Caatinga writes the real contract ID and WASM hash. Never replace that value with a hardcoded ID in application code; the committed Caatinga artifact is the source of truth.

## Contract development

The Soroban contract lives in `contracts/bounty-vault`. Run `cargo test --workspace` for the local lifecycle test. Once the Caatinga CLI is available, deployment will be driven by `caatinga.config.ts` and will update `caatinga.artifacts.json`.

For testnet deployment, install Caatinga and prepare a local Stellar identity:

```bash
npm install -g @caatinga/cli
stellar keys generate alice --fund --network testnet
ctg doctor --network testnet --source alice
ctg build bountyVault
ctg deploy bountyVault --network testnet --source alice
```

The contract exposes an admin-gated `upgrade(new_wasm_hash)` entrypoint so the upgrade demo can use `ctg upgrade bountyVault --network testnet --source alice` while Sentinel remains running.

The current testnet contract is recorded in [`caatinga.artifacts.json`](./caatinga.artifacts.json). It has been deployed and upgraded in place; the artifact history contains both WASM versions.

## Demo flow

1. Start Sentinel with `npm run dev`.
2. Click **Replay demo stream** to populate three realistic bounty events.
3. Click **Inject RPC fault** to show a recorded failure and retry path.
4. Run `ctg upgrade bountyVault --network testnet --source alice` in a second terminal.
5. Watch the active WASM hash and deployment activity update without restarting Sentinel.
