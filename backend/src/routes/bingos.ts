import { Hono } from "hono";
import { getDb } from "../firebase.js";
import type {
  ApiErrorResponse,
  BingoResponse,
  CreateBingoRequest,
} from "../types/index.js";

const bingos = new Hono();

const MONTH_RE = /^\d{4}-\d{2}$/;

function validateCreateBingoRequest(body: unknown): body is CreateBingoRequest {
  if (!body || typeof body !== "object") {
    return false;
  }

  const value = body as CreateBingoRequest;
  return (
    typeof value.month === "string" &&
    MONTH_RE.test(value.month) &&
    typeof value.at === "string" &&
    value.at.length > 0 &&
    Array.isArray(value.lines) &&
    value.lines.length > 0 &&
    value.lines.every(
      (line) =>
        Array.isArray(line) &&
        line.every((n) => typeof n === "number" && Number.isInteger(n)),
    )
  );
}

bingos.post("/bingos", async (c) => {
  try {
    const body = await c.req.json();

    if (!validateCreateBingoRequest(body)) {
      return c.json<ApiErrorResponse>({ error: "Invalid request body" }, 400);
    }

    const data = {
      month: body.month,
      at: body.at,
      lines: body.lines,
      createdAt: new Date().toISOString(),
    };

    const docRef = await getDb().collection("bingos").add(data);

    return c.json<BingoResponse>(
      {
        id: docRef.id,
        ...data,
      },
      201,
    );
  } catch (error) {
    console.error("POST /bingos failed:", error);
    const message =
      error instanceof Error ? error.message : "Failed to create bingo";
    return c.json<ApiErrorResponse>({ error: message }, 500);
  }
});

bingos.get("/bingos", async (c) => {
  try {
    const month = c.req.query("month");
    const db = getDb();

    let query = db.collection("bingos").orderBy("at", "desc");
    if (month) {
      if (!MONTH_RE.test(month)) {
        return c.json<ApiErrorResponse>(
          { error: "month must be YYYY-MM" },
          400,
        );
      }
      query = db
        .collection("bingos")
        .where("month", "==", month)
        .orderBy("at", "desc");
    }

    const snapshot = await query.get();
    const items: BingoResponse[] = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Omit<BingoResponse, "id">),
    }));

    return c.json({ bingos: items });
  } catch (error) {
    console.error("GET /bingos failed:", error);
    const message =
      error instanceof Error ? error.message : "Failed to fetch bingos";
    return c.json<ApiErrorResponse>({ error: message }, 500);
  }
});

export default bingos;
