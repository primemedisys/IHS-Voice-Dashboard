const runtime = (typeof window !== "undefined" && window.__CONFIG__) || {};

export const REFRESH_MS = Number(runtime.REFRESH_MS) || 20000;
export const MAX_BUBBLES = 8; // show the last N lines first, with "earlier messages" above

const SAME_ORIGIN_HOSTS = String(runtime.SAME_ORIGIN_HOSTS || "")
  .split(",")
  .map((h) => h.trim())
  .filter(Boolean);

const cleanBase = (v) =>
  String(v || "")
    .trim()
    .replace(/\/dashboard\/?$/, "")
    .replace(/\/voice\.html$/i, "")
    .replace(/\/$/, "");

const buildDefault = cleanBase(runtime.API_BASE ?? import.meta.env.VITE_API_BASE);

function readSaved() {
  try { return cleanBase(localStorage.getItem("apiBase")); } catch { return ""; }
}

/** Address fixed by env / runtime config ("" when none is set). */
export function configuredApiBase() {
  if (SAME_ORIGIN_HOSTS.includes(location.hostname)) return location.origin;
  if (buildDefault === "same-origin") return location.origin;
  return buildDefault;
}

/** True when the API address comes from env, so the login screen does not ask for it. */
export const hasConfiguredApi = () => Boolean(configuredApiBase());

/** Env address first; otherwise the address the user typed on a previous login. */
export function resolveApiBase() {
  return configuredApiBase() || readSaved();
}

export function saveApiBase(base) {
  try { localStorage.setItem("apiBase", base); } catch { /* ignore */ }
}

export const loadKey = () => {
  try { return sessionStorage.getItem("adminKey") || ""; } catch { return ""; }
};
export const saveKey = (key) => {
  try { sessionStorage.setItem("adminKey", key); } catch { /* ignore */ }
};
export const clearKey = () => {
  try { sessionStorage.removeItem("adminKey"); } catch { /* ignore */ }
};