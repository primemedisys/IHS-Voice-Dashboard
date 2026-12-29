import { useCallback, useEffect, useRef, useState } from "react";
import { REFRESH_MS } from "../config.js";

const EMPTY = { overview: null, callers: [], callbacks: [], reminders: [], patients: [] };

/**
 * Loads the dashboard data, refreshes it every REFRESH_MS, and keeps a cache of
 * per-person conversation details (caller_id -> detail JSON).
 */
export function useDashboard({ api, enabled, watchIds, toast }) {
  const [data, setData] = useState(EMPTY);
  const [details, setDetails] = useState({});
  const busy = useRef(false);
  const pending = useRef(new Set());
  const watchRef = useRef(watchIds);
  watchRef.current = watchIds;

  const load = useCallback(async (manual) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const [overview, callers, callbacks, reminders, patients] = await Promise.all([
        api.get("/staff/overview"),
        api.get("/staff/callers?limit=500"),
        api.get("/staff/callbacks?limit=300"),
        api.get("/appointments"),
        api.get("/staff/patients?limit=500"),
      ]);
      setData({ overview, callers, callbacks, reminders, patients });

      // refresh only the open conversations, so the page does not flicker
      const ids = [...new Set(watchRef.current.filter(Boolean))];
      const fresh = await Promise.all(
        ids.map((id) => api.get("/staff/callers/" + id).then((d) => [id, d]).catch(() => null))
      );
      setDetails((prev) => {
        const next = { ...prev };
        fresh.forEach((f) => { if (f) next[f[0]] = f[1]; });
        return next;
      });
      if (manual) toast("Refreshed");
    } catch (err) {
      if (err.status !== 401 && manual) toast(err.message, true);
    } finally {
      busy.current = false;
    }
  }, [api, toast]);

  useEffect(() => {
    if (!enabled) return undefined;
    load();
    const t = setInterval(() => { if (!document.hidden) load(); }, REFRESH_MS);
    return () => clearInterval(t);
  }, [enabled, load]);

  /** Fetch a person's detail once. Resolves true on success. */
  const ensureDetail = useCallback(async (id) => {
    if (!id || pending.current.has(id)) return true;
    if (details[id]) return true;
    pending.current.add(id);
    try {
      const d = await api.get("/staff/callers/" + id);
      setDetails((prev) => ({ ...prev, [id]: d }));
      return true;
    } catch (err) {
      if (err.status !== 401) toast(err.message, true);
      return false;
    } finally {
      pending.current.delete(id);
    }
  }, [api, details, toast]);

  const dropDetail = useCallback((id) => {
    setDetails((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const updateCallNotes = useCallback((callerId, callId, notes) => {
    setDetails((prev) => {
      const detail = prev[callerId];
      if (!detail) return prev;
      return { ...prev, [callerId]: { ...detail, calls: (detail.calls || []).map(
        (call) => call.call_id === callId ? { ...call, assistant_notes: notes } : call
      ) } };
    });
  }, []);

  const reset = useCallback(() => { setData(EMPTY); setDetails({}); }, []);

  return { data, details, load, ensureDetail, dropDetail, updateCallNotes, reset };
}
