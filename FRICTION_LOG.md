# Caatinga Friction Log

This log records the real deployment issues encountered while building Sentinel.

## 1. Empty project is not a valid Caatinga project

`ctg doctor` initially rejected the repository because the artifact file contained a placeholder contract ID. The fix was to use the valid version-2 artifact schema with an empty `contracts` map before deployment. Sentinel treats that state as `NOT_DEPLOYED` and keeps the dashboard usable.

## 2. Release safety is enforced during Caatinga build

`ctg build` rejected the first release build because integer overflow checks were not enabled. We added `overflow-checks = true` to the workspace release profile. This is now a permanent safety guard in `Cargo.toml`.

## 3. Workspace WASM path matters

Cargo emitted the optimized WASM under the workspace `target/wasm32v1-none/release/` directory, not inside the contract directory. The Caatinga config was corrected to point at that workspace output.

## 4. Constructor arguments must be explicit

Deployment failed until the constructor’s `admin` argument was configured as `"${source.address}"`. This keeps the deployer identity alias in the command while resolving the public address safely through Caatinga.

## 5. Numeric invoke arguments can look like aliases

Caatinga attempted to resolve `250` as a Stellar identity when invoking `create_bounty`. Prefixing numeric CLI arguments with a backslash (`\250`) allowed the value to pass through as a number.

## 6. Upgrade behavior is visible and useful

`ctg upgrade bountyVault --generate` preserved the contract ID, changed the WASM hash, appended an `in-place` history entry, regenerated bindings, and triggered Sentinel’s artifact watcher while the backend stayed online.

## Current warnings

The installed Stellar CLI is newer than Caatinga’s last-tested version, and the installed SDK is newer than the documented compatibility pin. Both are advisory warnings; the build, deploy, read, event ingestion, and upgrade flows succeeded on testnet.
