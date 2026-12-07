import { defineConfig } from "@caatinga/core";

export default defineConfig({
  project: "caatinga-sentinel",
  defaultNetwork: "testnet",
  contracts: {
    bountyVault: {
      path: "./contracts/bounty-vault",
      wasm: "./target/wasm32v1-none/release/bounty_vault.wasm",
      deployArgs: {
        admin: "${source.address}",
      },
    },
    canoaSettlement: {
      path: "./contracts/canoa-settlement",
      wasm: "./target/wasm32v1-none/release/canoa_settlement.wasm",
      deployArgs: {
        admin: "${source.address}",
      },
    },
  },
  networks: {
    testnet: {
      rpcUrl: "https://soroban-testnet.stellar.org",
      networkPassphrase: "Test SDF Network ; September 2015",
    },
  },
  frontend: {
    bindingsOutput: "./src/contracts/generated",
  },
});
