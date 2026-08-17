import { Hono } from "hono";
import { getDb } from "../firebase.js";
import type {
  ApiErrorResponse,
  CreateStampRequest,
  StampResponse,
} from "../types/index.js";

const stamps = new Hono();

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function validateCreateStampRequest(body: unknown): body is CreateStampRequest {
  if (!body || typeof body !== "object") {
    return false;
  }

  const value = body as CreateStampRequest;
  return (
    typeof value.habitId === "string" &&
    value.habitId.trim().length > 0 &&
    typeof value.date === "string" &&
    DATE_RE.test(value.date)
  );
}

stamps.post("/stamps", async (c) => {
  try {
    const body = await c.req.json();

    if (!validateCreateStampRequest(body)) {
      return c.json<ApiErrorResponse>({ error: "Invalid request body" }, 400);
    }

    const habitId = body.habitId.trim();
    const date = body.date;
    const db = getDb();

    const existing = await db
      .collection("stamps")
      .where("habitId", "==", habitId)
      .where("date", "==", date)
      .limit(1)
      .get();

    if (!existing.empty) {
      const doc = existing.docs[0]!;
      return c.json<StampResponse>({
        id: doc.id,
        ...(doc.data() as Omit<StampResponse, "id">),
      });
    }

    const data = {
      habitId,
      date,
      createdAt: new Date().toISOString(),
    };

    const docRef = await db.collection("stamps").add(data);

    return c.json<StampResponse>(
      {
        id: docRef.id,
        ...data,
      },
      201,
    );
  } catch (error) {
    console.error("POST /stamps failed:", error);
    const message =
      error instanceof Error ? error.message : "Failed to create stamp";
    return c.json<ApiErrorResponse>({ error: message }, 500);
  }
});

stamps.get("/stamps", async (c) => {
  try {
    const month = c.req.query("month"); // YYYY-MM optional
    const db = getDb();

    let query = db.collection("stamps").orderBy("date", "desc");

    if (month) {
      if (!/^\d{4}-\d{2}$/.test(month)) {
        return c.json<ApiErrorResponse>(
          { error: "month must be YYYY-MM" },
          400,
        );
      }
      const start = `${month}-01`;
      const end = `${month}-31`;
      query = db
        .collection("stamps")
        .where("date", ">=", start)
        .where("date", "<=", end)
        .orderBy("date", "desc");
    }

    const snapshot = await query.get();
    const items: StampResponse[] = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Omit<StampResponse, "id">),
    }));

    return c.json({ stamps: items });
  } catch (error) {
    console.error("GET /stamps failed:", error);
    const message =
      error instanceof Error ? error.message : "Failed to fetch stamps";
    return c.json<ApiErrorResponse>({ error: message }, 500);
  }
});

stamps.delete("/stamps/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const ref = getDb().collection("stamps").doc(id);
    const snapshot = await ref.get();

    if (!snapshot.exists) {
      return c.json<ApiErrorResponse>({ error: "Stamp not found" }, 404);
    }

    await ref.delete();
    return c.json({ ok: true });
  } catch (error) {
    console.error("DELETE /stamps/:id failed:", error);
    const message =
      error instanceof Error ? error.message : "Failed to delete stamp";
    return c.json<ApiErrorResponse>({ error: message }, 500);
  }
});

export default stamps;
