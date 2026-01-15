import { describe, it, expect } from "vitest";
import { makeFakePayment } from "../../src/fakes/fakePaymentProvider.js";

describe("Fake payment provider", () => {
  it("approves", async () => {
    const p = makeFakePayment("APPROVE");
    const out = await p.charge({ orderId: "o1", amountCents: 100, idempotencyKey: "k" });
    expect(out.type).toBe("APPROVED");
  });
});
