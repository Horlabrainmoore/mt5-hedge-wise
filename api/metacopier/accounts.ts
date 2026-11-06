import type { VercelRequest, VercelResponse } from "@vercel/node";

const METACOPIER_ACCOUNTS_URL =
  "https://api.metacopier.io/rest/api/v1/accounts";

/**
 * Server-side proxy for MetaCopier accounts.
 * Keep METACOPIER_API_KEY in the deployment environment; never send it to the browser.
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

  const apiKey = process.env.METACOPIER_API_KEY;
  if (!apiKey) {
    response.status(503).json({
      error: "MetaCopier is not configured on the server.",
    });
    return;
  }

  try {
    const upstream = await fetch(METACOPIER_ACCOUNTS_URL, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "X-API-KEY": apiKey,
      },
    });

    if (!upstream.ok) {
      // Do not pass upstream response bodies or credentials through to clients.
      response.status(upstream.status === 401 || upstream.status === 403 ? 502 : 502)
        .json({ error: "MetaCopier account request failed." });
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
