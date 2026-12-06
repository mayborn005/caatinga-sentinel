import "./caatinga-polyfills.js";
export { Client } from "./client.js";
export * from "./types.js";

export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CAADEBZJELMPE5NIBAV2DMOKSOPGUOU24TSBG6IOAHP6LCDL523K5TDE",
  },
} as const;