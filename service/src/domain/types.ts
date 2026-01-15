export type OrderStatus = "CREATED" | "PAID" | "FAILED";

export type Order = {
  id: string;
  amountCents: number;
  status: OrderStatus;

  transactionId?: string;
  failureReason?: string;

  // store exact prior response per idempotency key
  payIdempotency: Record<string, { statusCode: number; body: any }>;
};
