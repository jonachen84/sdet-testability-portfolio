import { buildApp } from "./app.js";
import { buildPaymentHttpClient } from "./adapters/paymentHttpClient.js";

const paymentBaseUrl = process.env.PAYMENT_BASE_URL ?? "http://localhost:4010";
const payment = buildPaymentHttpClient({ baseUrl: paymentBaseUrl });

const app = buildApp({ payment });

const port = Number(process.env.PORT ?? 3000);
await app.listen({ port, host: "0.0.0.0" });
console.log(`listening on :${port}`);
