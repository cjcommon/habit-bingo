import { Hono } from "hono";
import { getDb } from "../firebase.js";
import type {
  ApiErrorResponse,
  CreateHabitRequest,
  HabitResponse,
} from "../types/index.js";

const habits = new Hono();

function validateCreateHabitRequest(body: unknown): body is CreateHabitRequest {
  if (!body || typeof body !== "object") {
    return false;
  }

  const value = body as CreateHabitRequest;
  return (
    typeof value.label === "string" &&
    value.label.trim().length > 0 &&
    typeof value.color === "string" &&
    value.color.trim().length > 0 &&
    typeof value.order === "number" &&
    Number.isFinite(value.order)
  );
}

habits.post("/habits", async (c) => {
  try {
    const body = await c.req.json();

    if (!validateCreateHabitRequest(body)) {
      return c.json<ApiErrorResponse>({ error: "Invalid request body" }, 400);
    }

    const now = new Date().toISOString();
    const data = {
      label: body.label.trim(),
      color: body.color.trim(),
      order: body.order,
      createdAt: now,
      updatedAt: now,
    };

    const docRef = await getDb().collection("habits").add(data);

    return c.json<HabitResponse>(
      {
        id: docRef.id,
        ...data,
      },
      201,
    );
  } catch (error) {
    console.error("POST /habits failed:", error);
    const message =
      error instanceof Error ? error.message : "Failed to create habit";
    return c.json<ApiErrorResponse>({ error: message }, 500);
  }
});

habits.get("/habits", async (c) => {
  try {
    const snapshot = await getDb()
      .collection("habits")
      .orderBy("order", "asc")
      .get();

    const items: HabitResponse[] = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Omit<HabitResponse, "id">),
    }));

    return c.json({ habits: items });
  } catch (error) {
    console.error("GET /habits failed:", error);
    const message =
      error instanceof Error ? error.message : "Failed to fetch habits";
    return c.json<ApiErrorResponse>({ error: message }, 500);
  }
});

habits.get("/habits/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const snapshot = await getDb().collection("habits").doc(id).get();

    if (!snapshot.exists) {
      return c.json<ApiErrorResponse>({ error: "Habit not found" }, 404);
    }

    const data = snapshot.data() as Omit<HabitResponse, "id">;
    return c.json<HabitResponse>({ id: snapshot.id, ...data });
  } catch (error) {
    console.error("GET /habits/:id failed:", error);
    const message =
      error instanceof Error ? error.message : "Failed to fetch habit";
    return c.json<ApiErrorResponse>({ error: message }, 500);
  }
});

export default habits;
