import type { PaymentOutcome, PaymentPort } from "../ports/paymentPort.js";

export function buildPaymentHttpClient(input: { baseUrl: string; timeoutMs?: number }): PaymentPort {
  const timeoutMs = input.timeoutMs ?? 1500;

  return {
    async charge(req): Promise<PaymentOutcome> {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const res = await fetch(`${input.baseUrl}/charge`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "idempotency-key": req.idempotencyKey
          },
          body: JSON.stringify({ orderId: req.orderId, amountCents: req.amountCents }),
          signal: controller.signal
        });

        const json: any = await res.json().catch(() => null);
        if (!json || typeof json.status !== "string") return { type: "MALFORMED_RESPONSE" };

        if (json.status === "APPROVED" && typeof json.transactionId === "string") {
          return { type: "APPROVED", transactionId: json.transactionId };
        }
        if (json.status === "DECLINED" && typeof json.reason === "string") {
          return { type: "DECLINED", reason: json.reason };
        }
        return { type: "MALFORMED_RESPONSE" };
      } catch (e: any) {
        if (e?.name === "AbortError") return { type: "TIMEOUT" };
        return { type: "MALFORMED_RESPONSE" };
      } finally {
        clearTimeout(t);
      }
    }
  };
}
