import type { Order } from "./types.js";

export function createOrder(input: { id: string; amountCents: number }): Order {
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) {
    throw new Error("amountCents must be a positive integer");
  }

  return {
    id: input.id,
    amountCents: input.amountCents,
    status: "CREATED",
    payIdempotency: {}
  };
}
