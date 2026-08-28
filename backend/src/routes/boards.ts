import { Hono } from "hono";
import { getDb } from "../firebase.js";
import type {
  ApiErrorResponse,
  BoardResponse,
  UpsertBoardRequest,
} from "../types/index.js";

const boards = new Hono();

const MONTH_RE = /^\d{4}-\d{2}$/;

function validateUpsertBoardRequest(body: unknown): body is UpsertBoardRequest {
  if (!body || typeof body !== "object") {
    return false;
  }

  const value = body as UpsertBoardRequest;
  return (
    typeof value.month === "string" &&
    MONTH_RE.test(value.month) &&
    (value.size === 3 || value.size === 5) &&
    Array.isArray(value.cellIds) &&
    value.cellIds.length === value.size * value.size &&
    value.cellIds.every((id) => typeof id === "string" && id.length > 0)
  );
}

boards.post("/boards", async (c) => {
  try {
    const body = await c.req.json();

    if (!validateUpsertBoardRequest(body)) {
      return c.json<ApiErrorResponse>({ error: "Invalid request body" }, 400);
    }

    const db = getDb();
    const now = new Date().toISOString();
    const existing = await db
      .collection("boards")
      .where("month", "==", body.month)
      .limit(1)
      .get();

    const data = {
      month: body.month,
      size: body.size,
      cellIds: body.cellIds,
      updatedAt: now,
    };

    if (!existing.empty) {
      const doc = existing.docs[0]!;
      const createdAt =
        (doc.data() as { createdAt?: string }).createdAt ?? now;
      await doc.ref.set({ ...data, createdAt }, { merge: true });
      return c.json<BoardResponse>({
        id: doc.id,
        ...data,
        createdAt,
      });
    }

    const created = {
      ...data,
      createdAt: now,
    };
    const docRef = await db.collection("boards").add(created);

    return c.json<BoardResponse>(
      {
        id: docRef.id,
        ...created,
      },
      201,
    );
  } catch (error) {
    console.error("POST /boards failed:", error);
    const message =
      error instanceof Error ? error.message : "Failed to upsert board";
    return c.json<ApiErrorResponse>({ error: message }, 500);
  }
});

boards.get("/boards/:month", async (c) => {
  try {
    const month = c.req.param("month");
    if (!MONTH_RE.test(month)) {
      return c.json<ApiErrorResponse>(
        { error: "month must be YYYY-MM" },
        400,
      );
    }

    const snapshot = await getDb()
      .collection("boards")
      .where("month", "==", month)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return c.json<ApiErrorResponse>({ error: "Board not found" }, 404);
    }

    const doc = snapshot.docs[0]!;
    return c.json<BoardResponse>({
      id: doc.id,
      ...(doc.data() as Omit<BoardResponse, "id">),
    });
  } catch (error) {
    console.error("GET /boards/:month failed:", error);
    const message =
      error instanceof Error ? error.message : "Failed to fetch board";
    return c.json<ApiErrorResponse>({ error: message }, 500);
  }
});

export default boards;
