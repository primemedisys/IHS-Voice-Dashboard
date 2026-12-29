export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/** Small fetch wrapper around the voice-agent admin API. */
export function createApi({ base, key, onUnauthorized }) {
  async function request(path, opts = {}) {
    const isForm = opts.body instanceof FormData;
    const res = await fetch(String(base).replace(/\/$/, "") + path, {
      ...opts,
      headers: {
        "X-API-Key": key,
        "ngrok-skip-browser-warning": "1",
        ...(opts.body && !isForm ? { "Content-Type": "application/json" } : {}),
      },
    });
    if (res.status === 401) {
      onUnauthorized?.();
      throw new ApiError("401", 401);
    }
    if (res.status === 503) {
      throw new ApiError("Admin API is off (ADMIN_API_KEY is not set on the server).", 503);
    }
    if (!res.ok) {
      let detail = "";
      try { detail = (await res.json()).detail; } catch { /* ignore */ }
      if (Array.isArray(detail)) detail = detail.map((d) => (d.loc ? d.loc.slice(-1)[0] + ": " : "") + d.msg).join("; ");
      throw new ApiError(typeof detail === "string" && detail ? detail : `Request failed (${res.status})`, res.status);
    }
    if (res.status === 204) return null;
    return res.json();
  }

  const json = (body) => (body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body));

  return {
    get: (path) => request(path),
    post: (path, body) => request(path, { method: "POST", body: json(body) }),
    put: (path, body) => request(path, { method: "PUT", body: json(body) }),
    patch: (path, body) => request(path, { method: "PATCH", body: json(body) }),
    delete: (path) => request(path, { method: "DELETE" }),
  };
}
