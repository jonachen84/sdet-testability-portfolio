import Fastify, { FastifyInstance } from "fastify";
import { buildOrdersRoutes } from "./routes/orders.js";
import type { PaymentPort } from "./ports/paymentPort.js";

export type AppDeps = {
  payment: PaymentPort;
};

export function buildApp(deps: AppDeps): FastifyInstance {
  const app = Fastify({ logger: false });

  app.get("/healthz", async () => ({ ok: true }));

  app.register(buildOrdersRoutes(deps));

  // Initialize the server so it can be used with supertest
  app.server;

  return app;
}
