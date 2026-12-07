import test from "node:test";
import assert from "node:assert/strict";
import { PaymentOrchestrator } from "../src/payments.js";

test("payment journey records a failed partial state and recovers idempotently", () => {
  const payments = new PaymentOrchestrator();
  const payment = payments.simulateDemo();
  assert.equal(payment.status, "settled");
  assert.ok(payment.history.some((entry) => entry.status === "failed"));
  assert.equal(payments.summary().retrySafe, true);
  assert.equal(payments.simulateDemo().history.length, payment.history.length);
});

test("invalid transitions are rejected", () => {
  const payments = new PaymentOrchestrator();
  payments.createIntent({ id: "test-payment" });
  assert.throws(() => payments.transition("test-payment", "settled"), /invalid payment transition/);
});
