import { Hono } from "hono";
import { getDb } from "../firebase.js";
import type {
  ApiErrorResponse,
  SettingsResponse,
  UpsertSettingsRequest,
} from "../types/index.js";

const settings = new Hono();
const SETTINGS_DOC_ID = "default";

function validateUpsertSettingsRequest(
  body: unknown,
): body is UpsertSettingsRequest {
  if (!body || typeof body !== "object") {
    return false;
  }

  const value = body as UpsertSettingsRequest;
  return (
    (value.size === 3 || value.size === 4) &&
    (value.resetMode === "monthly" || value.resetMode === "manual")
  );
}

settings.put("/settings", async (c) => {
  try {
    const body = await c.req.json();

    if (!validateUpsertSettingsRequest(body)) {
      return c.json<ApiErrorResponse>({ error: "Invalid request body" }, 400);
    }

    const data = {
      size: body.size,
      resetMode: body.resetMode,
      updatedAt: new Date().toISOString(),
    };

    await getDb().collection("settings").doc(SETTINGS_DOC_ID).set(data, {
      merge: true,
    });

    return c.json<SettingsResponse>({
      id: SETTINGS_DOC_ID,
      ...data,
    });
  } catch (error) {
    console.error("PUT /settings failed:", error);
    const message =
      error instanceof Error ? error.message : "Failed to upsert settings";
    return c.json<ApiErrorResponse>({ error: message }, 500);
  }
});

settings.get("/settings", async (c) => {
  try {
    const snapshot = await getDb()
      .collection("settings")
      .doc(SETTINGS_DOC_ID)
      .get();

    if (!snapshot.exists) {
      return c.json<SettingsResponse>({
        id: SETTINGS_DOC_ID,
        size: 3,
        resetMode: "monthly",
        updatedAt: new Date(0).toISOString(),
      });
    }

    return c.json<SettingsResponse>({
      id: snapshot.id,
      ...(snapshot.data() as Omit<SettingsResponse, "id">),
    });
  } catch (error) {
    console.error("GET /settings failed:", error);
    const message =
      error instanceof Error ? error.message : "Failed to fetch settings";
    return c.json<ApiErrorResponse>({ error: message }, 500);
  }
});

export default settings;
