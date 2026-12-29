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

/** Date of birth as DD/MM/YYYY, or "Not added" when the patient has none. */
export function fmtDob(iso) {
  if (!iso) return "Not added";
  const [y, m, d] = String(iso).slice(0, 10).split("-");
  return y && m && d ? `${d}/${m}/${y}` : String(iso);
}

/**
 * Age text for a patient/caller: exact when a DOB is known, otherwise
 * "22 (approx., recorded Dec 2026)" using the month the age was recorded.
 */
export function ageLabel(person) {
  if (!person || person.age == null) return "Not recorded";
  const approx = person.age_is_approx ?? !person.date_of_birth;
  if (!approx) return String(person.age);
  const raw = person.age_recorded_on ? String(person.age_recorded_on).slice(0, 10) : null;
  const when = raw ? new Date(raw + "T12:00:00Z") : null;
  const month = when && !Number.isNaN(when.getTime())
    ? when.toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" })
    : null;
  return month ? `${person.age} (approx., recorded ${month})` : `${person.age} (approx.)`;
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
