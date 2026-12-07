const transitions = {
  created: ["funding"],
  funding: ["funded", "failed"],
  funded: ["settlement_pending", "refund_pending"],
  settlement_pending: ["settled", "failed"],
  refund_pending: ["refunded", "failed"],
  failed: ["retrying", "refunded"],
  retrying: ["funding", "settlement_pending", "failed"],
  settled: [],
  refunded: [],
};

export class PaymentOrchestrator {
  intents = new Map();

  createIntent(input) {
    if (this.intents.has(input.id)) return this.intents.get(input.id);
    const intent = {
      id: input.id,
      corridor: input.corridor ?? "US → LATAM",
      asset: input.asset ?? "USDC (SAC)",
      gross: input.gross ?? "250.00",
      fee: input.fee ?? "2.50",
      payer: input.payer ?? "payer.testnet",
      payee: input.payee ?? "merchant.testnet",
      status: "created",
      attempts: 0,
      idempotencyKeys: [],
      history: [{ status: "created", at: new Date().toISOString(), note: "Invoice intent accepted" }],
    };
    this.intents.set(intent.id, intent);
    return intent;
  }

  transition(id, nextStatus, { idempotencyKey, note } = {}) {
    const intent = this.intents.get(id);
    if (!intent) throw new Error(`payment intent not found: ${id}`);
    if (idempotencyKey && intent.idempotencyKeys.includes(idempotencyKey)) return intent;
    if (!transitions[intent.status].includes(nextStatus)) {
      throw new Error(`invalid payment transition ${intent.status} -> ${nextStatus}`);
    }
    if (idempotencyKey) intent.idempotencyKeys.push(idempotencyKey);
    intent.status = nextStatus;
    intent.attempts += nextStatus === "funding" || nextStatus === "settlement_pending" ? 1 : 0;
    intent.history.unshift({ status: nextStatus, at: new Date().toISOString(), note: note ?? "State transition recorded" });
    return intent;
  }

  simulateDemo() {
    const intent = this.createIntent({ id: "canoa-demo-001", corridor: "US → Brazil", asset: "USDC (SAC)", gross: "250.00", fee: "2.50", payer: "GCA…PAYER", payee: "GCB…PAYEE" });
    if (intent.status === "settled") return intent;
    this.transition(intent.id, "funding", { idempotencyKey: "fund-canoa-demo-001", note: "SAC transfer submitted" });
    this.transition(intent.id, "funded", { idempotencyKey: "funded-canoa-demo-001", note: "Contract balance verified" });
    this.transition(intent.id, "settlement_pending", { idempotencyKey: "settle-canoa-demo-001", note: "Payee + fee split queued" });
    this.transition(intent.id, "failed", { idempotencyKey: "fail-canoa-demo-001", note: "Anchor callback timed out; funds remain escrowed" });
    this.transition(intent.id, "retrying", { idempotencyKey: "retry-canoa-demo-001", note: "Retry scheduled with idempotent key" });
    this.transition(intent.id, "settlement_pending", { idempotencyKey: "settle-canoa-demo-001-retry", note: "Settlement resumed after reconciliation" });
    this.transition(intent.id, "settled", { idempotencyKey: "settled-canoa-demo-001", note: "99% payee / 1% operator fee settled" });
    return intent;
  }

  list() { return [...this.intents.values()].map((intent) => ({ ...intent, history: intent.history.slice(0, 10) })); }

  summary() {
    const items = this.list();
    return {
      total: items.length,
      settled: items.filter((item) => item.status === "settled").length,
      failed: items.filter((item) => item.status === "failed").length,
      pending: items.filter((item) => !["settled", "refunded"].includes(item.status)).length,
      retrySafe: items.every((item) => item.idempotencyKeys.length === new Set(item.idempotencyKeys).size),
    };
  }
}
