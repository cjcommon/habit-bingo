import { Hono } from "hono";
import { cors } from "hono/cors";
import { serve } from "@hono/node-server";

const app = new Hono();

app.use("*", cors());

app.get("/health", (c) =>
  c.json({ status: "ok", service: "habit-bingo-backend" }),
);

const port = Number(process.env.PORT ?? 3001);

serve({ fetch: app.fetch, port }, () => {
  console.log(`Backend running at http://localhost:${port}`);
});

export default app;
