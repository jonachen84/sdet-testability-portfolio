import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import request from "supertest";
import { buildApp } from "../../service/src/app.js";
import { makeFakePayment } from "../../test-support/src/fakes/fakePaymentProvider.js";
import { FastifyInstance } from "fastify";

async function createOrder(app: ReturnType<typeof buildApp>, amountCents = 1000) {
  const res = await request(app.server).post("/orders").send({ amountCents });
  expect(res.status).toBe(201);
  expect(res.body.status).toBe("CREATED");
  return res.body.id as string;
}

describe("Orders component", () => {
  describe("Happy paths", () => {
    let app: FastifyInstance;

    beforeAll(async () => {
      app = buildApp({ payment: makeFakePayment("APPROVE") });
      await app.ready();
    });

    afterAll(async () => {
      await app.close();
    });

    it("creates and pays an order (APPROVED)", async () => {
      const id = await createOrder(app, 1234);

      const pay = await request(app.server)
        .post(`/orders/${id}/pay`)
        .set("Idempotency-Key", "abc")
        .send();

      expect(pay.status).toBe(200);
      expect(pay.body.status).toBe("PAID");
    });

    it("idempotency: paying twice with same key is stable", async () => {
      const id = await createOrder(app, 500);

      const p1 = await request(app.server)
        .post(`/orders/${id}/pay`)
        .set("Idempotency-Key", "k1")
        .send();
      const p2 = await request(app.server)
        .post(`/orders/${id}/pay`)
        .set("Idempotency-Key", "k1")
        .send();

      expect(p2.status).toBe(p1.status);
      expect(p2.body).toEqual(p1.body);
    });
  });

  describe("Failure modes", () => {
    let app: FastifyInstance;

    afterEach(async () => {
      await app.close();
    });

    it("DECLINED: pay returns 402 and order becomes FAILED with reason", async () => {
      app = buildApp({ payment: makeFakePayment("DECLINE") });
      await app.ready();
      const id = await createOrder(app, 1234);

      const pay = await request(app.server)
        .post(`/orders/${id}/pay`)
        .set("Idempotency-Key", "decline-1")
        .send();

      expect(pay.status).toBe(402);
      expect(pay.body.status).toBe("FAILED");
      expect(pay.body.failureReason).toBeTruthy();

      const get = await request(app.server).get(`/orders/${id}`).send();
      expect(get.status).toBe(200);
      expect(get.body.status).toBe("FAILED");
      expect(get.body.failureReason).toBeTruthy();
    });

    it("TIMEOUT: pay returns 504 and order stays CREATED (retryable policy)", async () => {
      app = buildApp({ payment: makeFakePayment("TIMEOUT") });
      await app.ready();
      const id = await createOrder(app, 500);

      const pay = await request(app.server)
        .post(`/orders/${id}/pay`)
        .set("Idempotency-Key", "timeout-1")
        .send();

      expect(pay.status).toBe(504);
      // Policy: remain CREATED so the client can retry deterministically
      expect(pay.body.status).toBe("CREATED");

      const get = await request(app.server).get(`/orders/${id}`).send();
      expect(get.status).toBe(200);
      expect(get.body.status).toBe("CREATED");
    });

    it("MALFORMED_RESPONSE: pay returns 502 and order becomes FAILED with provider error", async () => {
      app = buildApp({ payment: makeFakePayment("MALFORMED") });
      await app.ready();
      const id = await createOrder(app, 777);

      const pay = await request(app.server)
        .post(`/orders/${id}/pay`)
        .set("Idempotency-Key", "malformed-1")
        .send();

      expect(pay.status).toBe(502);
      expect(pay.body.status).toBe("FAILED");
      expect(pay.body.failureReason).toBe(
        "PAYMENT_PROVIDER_MALFORMED_RESPONSE"
      );

      const get = await request(app.server).get(`/orders/${id}`).send();
      expect(get.status).toBe(200);
      expect(get.body.status).toBe("FAILED");
      expect(get.body.failureReason).toBe(
        "PAYMENT_PROVIDER_MALFORMED_RESPONSE"
      );
    });

    it("Idempotency replays failures: same key returns identical response for DECLINED", async () => {
      app = buildApp({ payment: makeFakePayment("DECLINE") });
      await app.ready();
      const id = await createOrder(app, 999);

      const p1 = await request(app.server)
        .post(`/orders/${id}/pay`)
        .set("Idempotency-Key", "idem-fail-1")
        .send();

      const p2 = await request(app.server)
        .post(`/orders/${id}/pay`)
        .set("Idempotency-Key", "idem-fail-1")
        .send();

      expect(p2.status).toBe(p1.status);
      expect(p2.body).toEqual(p1.body);
    });

    it("Missing Idempotency-Key returns 400 (explicit contract)", async () => {
      app = buildApp({ payment: makeFakePayment("APPROVE") });
      await app.ready();
      const id = await createOrder(app, 100);

      const pay = await request(app.server)
        .post(`/orders/${id}/pay`)
        .send();

      expect(pay.status).toBe(400);
      expect(pay.body.error).toBe("MISSING_IDEMPOTENCY_KEY");
    });
  });
});
