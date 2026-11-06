import type { VercelRequest, VercelResponse } from "@vercel/node";
import { loadMetaCopierConfig } from "./config";

/**
 * Server-side MetaCopier accounts endpoint. The secret key never reaches the browser.
 */
export default async function handler(
  request: VercelRequest,
  response: VercelResponse,
): Promise<void> {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    response.status(405).json({ error: "Method not allowed" });
    return;
  }

  let config;
  try {
    config = loadMetaCopierConfig();
  } catch (error) {
    response.status(503).json({
      error: error instanceof Error
        ? error.message
        : "MetaCopier is not configured on the server.",
    });
    return;
  }

  try {
    const upstream = await fetch(`${config.apiBaseUrl}/rest/api/v1/accounts`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "X-API-KEY": config.apiKey,
      },
    });

    if (!upstream.ok) {
      response.status(502).json({
        error: "MetaCopier account request failed. Check server logs and API-key permissions.",
      });
      return;
    }

    const payload: unknown = await upstream.json();
    const accounts = Array.isArray(payload)
      ? payload
      : isRecord(payload) && Array.isArray(payload.data)
        ? payload.data
        : null;

    if (!accounts) {
      response.status(502).json({
        error: "MetaCopier returned an unexpected accounts response.",
      });
      return;
    }

    response.setHeader("Cache-Control", "no-store");
    response.status(200).json({ accounts });
  } catch {
    response.status(502).json({
      error: "Unable to reach MetaCopier. Try again shortly.",
    });
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
