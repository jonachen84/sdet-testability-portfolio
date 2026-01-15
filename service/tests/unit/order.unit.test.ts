import { describe, it, expect } from "vitest";
import { createOrder } from "../../src/domain/order.js";

describe("Order domain", () => {
  it("creates a CREATED order", () => {
    const o = createOrder({ id: "o1", amountCents: 100 });
    expect(o.status).toBe("CREATED");
    expect(o.amountCents).toBe(100);
  });

  it("rejects non-positive amounts", () => {
    expect(() => createOrder({ id: "o1", amountCents: 0 })).toThrow();
  });
});
