import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { buildApp } from "../../service/src/app.js";
import { makeFakePayment } from "../../test-support/src/fakes/fakePaymentProvider.js";
import { FastifyInstance } from "fastify";

describe("E2E smoke", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    // Note: for a true E2E test, we'd want to point this at a real deployed instance
    app = buildApp({ payment: makeFakePayment("APPROVE") });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("returns healthz", async () => {
    const response = await request(app.server).get("/healthz");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
  });
});
