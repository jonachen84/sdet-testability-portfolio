export type PaymentOutcome =
  | { type: "APPROVED"; transactionId: string }
  | { type: "DECLINED"; reason: string }
  | { type: "TIMEOUT" }
  | { type: "MALFORMED_RESPONSE" };

export type PaymentPort = {
  charge(input: { orderId: string; amountCents: number; idempotencyKey: string }): Promise<PaymentOutcome>;
};
