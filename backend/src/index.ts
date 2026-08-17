import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import bingos from "./routes/bingos.js";
import boards from "./routes/boards.js";
import habits from "./routes/habits.js";
import health from "./routes/health.js";
import settings from "./routes/settings.js";
import stamps from "./routes/stamps.js";
import type { ApiErrorResponse } from "./types/index.js";

const app = new Hono();

app.use(
  "*",
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:3000",
      "http://127.0.0.1:5173",
    ],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
  }),
);

app.route("/", health);
app.route("/", habits);
app.route("/", stamps);
app.route("/", boards);
app.route("/", bingos);
app.route("/", settings);

app.notFound((c) => c.json<ApiErrorResponse>({ error: "Not found" }, 404));

app.onError((error, c) => {
  console.error("Unhandled error:", error);
  const message =
    error instanceof Error ? error.message : "Internal Server Error";
  return c.json<ApiErrorResponse>({ error: message }, 500);
});

const port = Number(process.env.PORT ?? 3001);

serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    console.log(`Backend server running at http://localhost:${info.port}`);
  },
);

export default app;
