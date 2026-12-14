const IST = "Asia/Kolkata";

export const initials = (name) =>
  (name || "?").trim().split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";

export const label = (s) => String(s || "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export function fmtDate(iso) {
  if (!iso) return "–";
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", timeZone: IST });
}

export function fmtDay(value) {
  return value ? new Date(value + "T12:00:00+05:30").toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric", timeZone: IST,
  }) : "–";
}

export function fmtDateTime(iso) {
  if (!iso) return "–";
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: true, timeZone: IST,
  });
}

export function fmtPhone(p) {
  const raw = String(p || "").trim();
  const m = /^\+91(\d{5})(\d{5})$/.exec(raw.replace(/[^\d+]/g, ""));
  return m ? `+91 ${m[1]} ${m[2]}` : raw || "–";
}

export function matchesSearch(obj, fields, query) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return fields.some((f) => String(obj[f] ?? "").toLowerCase().includes(q));
}

export function countCallers(list = []) {
  return {
    open: list.filter((c) => c.status === "open").length,
    approved: list.filter((c) => c.status === "approved").length,
    declined: list.filter((c) => c.status === "declined").length,
    all: list.length,
  };
}
