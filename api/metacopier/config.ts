/** Server-only MetaCopier configuration. Do not expose these values as VITE_* variables. */
export type MetaCopierConfig = {
  apiKey: string;
  apiBaseUrl: string;
};

const DEFAULT_API_BASE_URL = "https://api.metacopier.io";
const ALLOWED_API_HOSTS = new Set(["api.metacopier.io", "api.metacopier.dev"]);

export function loadMetaCopierConfig(
  env: NodeJS.ProcessEnv = process.env,
): MetaCopierConfig {
  const apiKey = env.METACOPIER_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("MetaCopier is not configured on the server.");
  }

  const configuredBaseUrl = env.METACOPIER_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL;
  let parsedBaseUrl: URL;
  try {
    parsedBaseUrl = new URL(configuredBaseUrl);
  } catch {
    throw new Error("METACOPIER_API_BASE_URL must be a valid URL.");
  }

  if (
    parsedBaseUrl.protocol !== "https:" ||
    !ALLOWED_API_HOSTS.has(parsedBaseUrl.hostname) ||
    parsedBaseUrl.username ||
    parsedBaseUrl.password ||
    parsedBaseUrl.search ||
    parsedBaseUrl.hash
  ) {
    throw new Error(
      "METACOPIER_API_BASE_URL must use HTTPS and a supported MetaCopier API host.",
    );
  }

  return {
    apiKey,
    apiBaseUrl: parsedBaseUrl.toString().replace(/\/$/, ""),
  };
}
