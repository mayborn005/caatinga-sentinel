# Caatinga Sentinel

Caatinga Sentinel is an upgrade-resilient Soroban operations backend that now includes **Canoa RailGuard**, a testnet-only settlement control plane for Latin American cross-border payments. It resolves contract deployments from `caatinga.artifacts.json`, indexes live Soroban events, persists its cursor and event journal, and exposes an escrow state machine for failed and partial payment states.

## Why it matters

Contract IDs and WASM hashes change during real Soroban development. A backend that hardcodes an address can silently read stale state or send work to the wrong deployment. Sentinel treats Caatinga artifacts as the source of truth and turns contract lifecycle changes into observable, recoverable operations.

## What is built

- Artifact-aware contract resolver with live file watching.
- Soroban RPC event indexer with cursor pagination and XDR decoding.
- Atomic durable journal for events, metrics, activity, and cursors.
- Idempotent event keys and exponential retry backoff.
- Operator dashboard with deployment timeline, event stream, reliability metrics, and failure simulation.
- Rust Soroban `BountyVault` contract with versioning, events, and admin-gated upgrades.
- Rust Soroban `CanoaSettlement` contract using a Stellar Asset Contract for escrow, fee splitting, settlement, and refunds.
- Payment orchestrator that models `funded → settlement_pending → failed → retrying → settled` without double-paying.
- Webhook inbox that quarantines out-of-order events, blocks duplicates, and emits deterministic reconciliation receipts.
- Pre-settlement risk checks for supported assets, amount limits, destination presence, and compliance boundaries.

```text
Soroban RPC → artifact-aware indexer → durable journal → HTTP API → operator dashboard
```

## Quick start

```bash
npm install
npm test
npm run build
cargo test --workspace
npm run dev
```

Open `http://localhost:8787` for the Sentinel control room. The main API endpoints are:

```text
GET  /health
GET  /api/deployments/current
GET  /api/deployments/history
GET  /api/events
GET  /api/metrics
GET  /api/payments
POST /api/payments/intents
GET  /api/payments/:id
POST /api/payments/:id/events
GET  /api/payments/:id/receipt
POST /api/demo/seed
POST /api/demo/failure
POST /api/demo/payment
```

The demo endpoints are local-only controls. The indexer uses the active contract ID from Caatinga artifacts for real Soroban RPC events.

## Current status

The first end-to-end milestone is complete: Sentinel resolves a real testnet deployment, ingests live Soroban events, watches artifact changes, survives an in-place contract upgrade without a restart, and persists its event journal and RPC cursor to `.data/sentinel-state.json`. The local journal is intentionally replaceable with PostgreSQL for hosted production use.

Never replace the active contract ID with a hardcoded value in application code; the committed Caatinga artifact is the source of truth.

## Contract development and deployment

The Soroban contract lives in `contracts/bounty-vault`. Deployment is driven by `caatinga.config.ts` and updates `caatinga.artifacts.json`.

```bash
npm install -g @caatinga/cli
stellar keys generate sentinel --fund --network testnet
ctg doctor --network testnet --source sentinel
ctg build bountyVault
ctg deploy bountyVault --network testnet --source sentinel
```

The contract exposes an admin-gated `upgrade(new_wasm_hash)` entrypoint. Upgrade it while Sentinel is running:

```bash
ctg upgrade bountyVault --network testnet --source sentinel --generate
```

### Canoa payment track

The `CanoaSettlement` contract is configured in `caatinga.config.ts`. It accepts a Stellar asset/SAC address, holds the gross invoice amount, and settles a capped fee split to the payee and operator. Build and deploy it with:

```bash
ctg build canoaSettlement
ctg deploy canoaSettlement --network testnet --source sentinel
ctg generate canoaSettlement --network testnet
```

Run the local payment demo at the dashboard's **Canoa settlement rail** panel. It deliberately creates an out-of-order webhook, duplicate event, ambiguous external-rail failure, retry, and final settlement with a visible receipt. Research, risk assumptions, testnet evidence, and cost-estimate commands are in [`docs/`](./docs/).

The Canoa contract is live on Stellar testnet at [`CCMLTV45GOIXUNNY4R33NQYPJTMNCTUWPEADIW4O6MXPAGCABQ3NTSWV`](https://stellar.expert/explorer/testnet/contract/CCMLTV45GOIXUNNY4R33NQYPJTMNCTUWPEADIW4O6MXPAGCABQ3NTSWV). Its WASM hash and deployment metadata are recorded in [`caatinga.artifacts.json`](./caatinga.artifacts.json), and generated bindings are under [`src/contracts/generated/canoaSettlement`](./src/contracts/generated/canoaSettlement).

The current testnet contract is recorded in [`caatinga.artifacts.json`](./caatinga.artifacts.json). It is deployed at [`CAADEBZJELMPE5NIBAV2DMOKSOPGUOU24TSBG6IOAHP6LCDL523K5TDE`](https://stellar.expert/explorer/testnet/contract/CAADEBZJELMPE5NIBAV2DMOKSOPGUOU24TSBG6IOAHP6LCDL523K5TDE), currently reports version `2`, and has an in-place upgrade entry in artifact history.

## Demo flow

1. Start Sentinel with `npm run dev`.
2. Click **Replay demo stream** to populate three realistic bounty events.
3. Click **Inject RPC fault** to show a recorded failure and retry path.
4. Run the `ctg upgrade` command above in a second terminal.
5. Watch the active WASM hash and deployment activity update without restarting Sentinel.

## Hackathon deliverables

- Public repository and startup instructions.
- Deployment configuration, generated bindings, and versioned artifacts.
- Live contract upgrade demonstration.
- Failure evidence through retry tests, dashboard controls, and `FRICTION_LOG.md`.
- Secure key-management guidance: secrets stay in the Stellar CLI keystore; `.env`, runtime state, and build outputs are ignored.
- Copy-ready submission text and rubric mapping in [`SUBMISSION.md`](./SUBMISSION.md).
- 90-second narration and shot plan in [`DEMO_SCRIPT.md`](./DEMO_SCRIPT.md).
- Submission-ready local video: `canoa-railguard-demo-submission.mp4` (ignored by Git because it is an upload artifact).

## Development checks

```bash
npm run build
npm test
cargo test --workspace --offline
npx ctg doctor --network testnet
npx ctg status --network testnet
npm audit --omit=dev --audit-level=high
```
