import { describe, it, expect } from "vitest";
import Ajv from "ajv/dist/2020";
import schema from "./schemas/paymentResponse.schema.json";

const ajv = new Ajv({ allErrors: true, strict: true });
const validate = ajv.compile(schema);

describe("Payment provider contract (consumer expectations)", () => {
  it("accepts APPROVED response shape", () => {
    const payload = { status: "APPROVED", transactionId: "tx_123" };
    expect(validate(payload)).toBe(true);
  });

  it("accepts DECLINED response shape", () => {
    const payload = { status: "DECLINED", reason: "INSUFFICIENT_FUNDS" };
    expect(validate(payload)).toBe(true);
  });

  it("rejects breaking change: missing transactionId on APPROVED", () => {
    const payload = { status: "APPROVED" };
    expect(validate(payload)).toBe(false);
  });

  it("rejects breaking change: unknown status enum", () => {
    const payload: any = { status: "PENDING", transactionId: "tx_123" };
    expect(validate(payload)).toBe(false);
  });

  it("rejects breaking change: additional unexpected fields", () => {
    const payload: any = { status: "APPROVED", transactionId: "tx_123", extra: "nope" };
    expect(validate(payload)).toBe(false);
  });

  it("rejects ambiguous payload containing both transactionId and reason", () => {
    const payload: any = { status: "APPROVED", transactionId: "tx_123", reason: "SHOULD_NOT_EXIST" };
    expect(validate(payload)).toBe(false);
  });
});
