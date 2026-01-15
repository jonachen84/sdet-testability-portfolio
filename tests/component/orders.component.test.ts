import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { buildApp } from "../../service/src/app.js";
import { makeFakePayment } from "../../test-support/src/fakes/fakePaymentProvider.js";
import { FastifyInstance } from "fastify";

describe("Orders component", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = buildApp({ payment: makeFakePayment("APPROVE") });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("creates and pays an order (APPROVED)", async () => {
    const create = await request(app.server).post("/orders").send({ amountCents: 1234 });
    expect(create.status).toBe(201);
    const { id } = create.body;

    const pay = await request(app.server)
      .post(`/orders/${id}/pay`)
      .set("Idempotency-Key", "abc")
      .send();

    expect(pay.status).toBe(200);
    expect(pay.body.status).toBe("PAID");
  });

  it("idempotency: paying twice with same key is stable", async () => {
    const create = await request(app.server).post("/orders").send({ amountCents: 500 });
    const { id } = create.body;

    const p1 = await request(app.server).post(`/orders/${id}/pay`).set("Idempotency-Key", "k1").send();
    const p2 = await request(app.server).post(`/orders/${id}/pay`).set("Idempotency-Key", "k1").send();

    expect(p2.status).toBe(p1.status);
    expect(p2.body).toEqual(p1.body);
  });

  it("creates and pays an order (DECLINED)", async () => {
    const app = buildApp({ payment: makeFakePayment("DECLINE") });
    await app.ready();

    try {
      const create = await request(app.server).post("/orders").send({ amountCents: 1234 });
      expect(create.status).toBe(201);
      const { id } = create.body;

      const pay = await request(app.server)
        .post(`/orders/${id}/pay`)
        .set("Idempotency-Key", "abc")
        .send();

      expect(pay.status).toBe(402);
      expect(pay.body.status).toBe("FAILED");
    } finally {
      await app.close();
    }
  });
});
