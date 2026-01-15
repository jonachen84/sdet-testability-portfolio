import type { PaymentPort, PaymentOutcome } from "../../../service/src/ports/paymentPort.js";

export type FakeMode = "APPROVE" | "DECLINE" | "TIMEOUT" | "MALFORMED";

export function makeFakePayment(mode: FakeMode): PaymentPort {
  return {
    async charge(): Promise<PaymentOutcome> {
      if (mode === "APPROVE") return { type: "APPROVED", transactionId: "tx_123" };
      if (mode === "DECLINE") return { type: "DECLINED", reason: "INSUFFICIENT_FUNDS" };
      if (mode === "TIMEOUT") return { type: "TIMEOUT" };
      return { type: "MALFORMED_RESPONSE" };
    }
  };
}
