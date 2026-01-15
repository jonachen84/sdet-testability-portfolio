import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { randomUUID } from "node:crypto";

import type { AppDeps } from "../app.js";
import type { Order } from "../domain/types.js";
import { createOrder } from "../domain/order.js";

class InMemoryOrdersRepo {
  private readonly orders = new Map<string, Order>();

  create(order: Order): void {
    this.orders.set(order.id, order);
  }

  get(id: string): Order | undefined {
    return this.orders.get(id);
  }

  update(order: Order): void {
    this.orders.set(order.id, order);
  }
}

// One repo instance per module load, for in-memory testing purposes
const ordersRepo = new InMemoryOrdersRepo();

const CreateOrderBody = z.object({
  amountCents: z.number().int().positive()
});

function orderResponse(order: Order) {
  return {
    id: order.id,
    amountCents: order.amountCents,
    status: order.status,
    transactionId: order.transactionId ?? null,
    failureReason: order.failureReason ?? null
  };
}

export function buildOrdersRoutes(deps: AppDeps): FastifyPluginAsync {
  return async (app) => {
    app.post("/orders", async (req, reply) => {
      const parsed = CreateOrderBody.safeParse(req.body);
      if (!parsed.success) {
        return reply.status(400).send({
          error: "VALIDATION_ERROR",
          details: parsed.error.flatten()
        });
      }

      const id = randomUUID();
      const order = createOrder({ id, amountCents: parsed.data.amountCents });
      ordersRepo.create(order);

      return reply.status(201).send(orderResponse(order));
    });

    app.get("/orders/:id", async (req, reply) => {
      const id = (req.params as any).id as string;
      const order = ordersRepo.get(id);
      if (!order) return reply.status(404).send({ error: "NOT_FOUND" });
      return reply.status(200).send(orderResponse(order));
    });

    app.post("/orders/:id/pay", async (req, reply) => {
      const id = (req.params as any).id as string;
      const raw = req.headers["idempotency-key"];
      const idempotencyKey = typeof raw === "string" ? raw.trim() : "";

      if (!idempotencyKey) {
        return reply.status(400).send({ error: "MISSING_IDEMPOTENCY_KEY" });
      }

      const order = ordersRepo.get(id);
      if (!order) return reply.status(404).send({ error: "NOT_FOUND" });

      const replay = order.payIdempotency[idempotencyKey];
      if (replay) return reply.status(replay.statusCode).send(replay.body);

      const outcome = await deps.payment.charge({
        orderId: order.id,
        amountCents: order.amountCents,
        idempotencyKey
      });

      let statusCode: number;
      let updated: Order = order;

      if (outcome.type === "APPROVED") {
        updated = { ...order, status: "PAID", transactionId: outcome.transactionId, failureReason: undefined };
        statusCode = 200;
      } else if (outcome.type === "DECLINED") {
        updated = { ...order, status: "FAILED", failureReason: outcome.reason, transactionId: undefined };
        statusCode = 402;
      } else if (outcome.type === "TIMEOUT") {
        // policy: leave as CREATED so it can be retried deterministically
        updated = { ...order };
        statusCode = 504;
      } else {
        updated = { ...order, status: "FAILED", failureReason: "PAYMENT_PROVIDER_MALFORMED_RESPONSE", transactionId: undefined };
        statusCode = 502;
      }

      const body = orderResponse(updated);

      // Persist state + idempotency response
      updated.payIdempotency[idempotencyKey] = { statusCode, body };
      ordersRepo.update(updated);

      return reply.status(statusCode).send(body);
    });
  };
}
