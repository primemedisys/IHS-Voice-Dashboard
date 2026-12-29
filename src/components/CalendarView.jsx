import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarClock, CalendarDays, CalendarPlus, CheckCircle2, ChevronLeft, ChevronRight, Clock, History,
  Plus, RefreshCw, RotateCcw, UserRound, X, XCircle,
} from "lucide-react";
import { useDash } from "../context.js";
import { STAGE_LABEL } from "../stages.js";
import { fmtPhone, label } from "../utils.js";
import "../calendar.css";

/* ── IST date helpers (dates are plain YYYY-MM-DD strings, no UTC drift) ── */
const pad = (n) => String(n).padStart(2, "0");
const parseIso = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const isoDate = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const addDays = (s, n) => { const d = parseIso(s); d.setUTCDate(d.getUTCDate() + n); return isoDate(d); };
const weekdayMon = (s) => (parseIso(s).getUTCDay() + 6) % 7;          // 0 = Monday
const startOfWeek = (s) => addDays(s, -weekdayMon(s));
const startOfMonth = (s) => `${s.slice(0, 7)}-01`;
const addMonths = (s, n) => { const d = parseIso(startOfMonth(s)); d.setUTCMonth(d.getUTCMonth() + n); return isoDate(d); };
function todayIst() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}
const IST_OFFSET_MS = 330 * 60000;
/** Convert an API timestamp (ISO with timezone) to an IST date string + minutes since midnight. */
function istParts(value) {
  const d = new Date(new Date(value).getTime() + IST_OFFSET_MS);
  return { date: d.toISOString().slice(0, 10), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DOW_SHORT = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const DOW_LONG = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const STATUS_LABEL = { confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled" };

function fmtBookingDate(iso) {
  const d = parseIso(iso);
  return `${DOW_LONG[weekdayMon(iso)]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
function fmtTime(minutes) {
  const h24 = Math.floor(minutes / 60), m = minutes % 60;
  return `${h24 % 12 || 12}:${pad(m)} ${h24 >= 12 ? "PM" : "AM"}`;
}
function fmtStamp(value) {
  if (!value) return "–";
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata",
  });
}
export default function CalendarView() {
  const { api, panel, toast, load } = useDash();
  const today = useMemo(() => todayIst(), []);
  const [monthStart, setMonthStart] = useState(() => startOfMonth(today));
  const [rows, setRows] = useState(null);
  const [requests, setRequests] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [history, setHistory] = useState(null);
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const pendingSelect = useRef(null);
  const seq = useRef(0);
  const actor = panel === "doctor" ? "Dr. Pushpak Samal" : "Clinic Assistant";

  const gridStart = useMemo(() => startOfWeek(monthStart), [monthStart]);
  const gridDays = useMemo(() => {
    const last = addDays(addMonths(monthStart, 1), -1);
    return (Math.floor((parseIso(last) - parseIso(gridStart)) / 86400000 / 7) + 1) * 7;
  }, [monthStart, gridStart]);
  const rangeStart = useMemo(() => new Date(`${gridStart}T00:00:00+05:30`).toISOString(), [gridStart]);
  const rangeEnd = useMemo(() => new Date(`${addDays(gridStart, gridDays)}T00:00:00+05:30`).toISOString(), [gridStart, gridDays]);

  /* ── data loading ── */
  const loadWeek = useCallback(async (quiet = false) => {
    const id = ++seq.current;
    if (!quiet) setLoading(true);
    setError("");
    try {
      const [bookings, pending] = await Promise.all([
        api.get(`/staff/bookings?start=${encodeURIComponent(rangeStart)}&end=${encodeURIComponent(rangeEnd)}`),
        api.get("/staff/booking-requests"),
      ]);
      if (id !== seq.current) return;
      setRows(bookings);
      setRequests(pending);
      const want = pendingSelect.current;
      if (want && bookings.some((b) => b.id === want)) {
        pendingSelect.current = null;
        setSelectedId(want);
      }
    } catch (err) {
      if (id !== seq.current) return;
      if (err.status !== 401) setError(err.message || "Could not load bookings.");
      setRows((cur) => cur ?? []);
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [api, rangeStart, rangeEnd]);

  useEffect(() => {
    setSelectedId(null);
    setHistory(null);
    loadWeek();
  }, [loadWeek]);

  const loadHistory = useCallback(async (id) => {
    setHistory({ id, rows: null });
    try {
      const events = await api.get(`/staff/bookings/${id}/history`);
      setHistory((cur) => (cur?.id === id ? { id, rows: events } : cur));
    } catch (err) {
      if (err.status !== 401) setHistory((cur) => (cur?.id === id ? { id, error: err.message } : cur));
    }
  }, [api]);

  useEffect(() => {
    if (!selectedId) { setHistory(null); return; }
    loadHistory(selectedId);
  }, [selectedId, loadHistory]);

  /* ── view model ── */
  const bookings = useMemo(() => (rows || []).map((row) => {
    const { date, minutes } = istParts(row.appointment_at);
    return {
      id: row.id, patientId: row.patient_id, name: row.patient_name || "Unknown",
      phone: row.phone || "", date, start: minutes, stage: row.stage, status: row.status,
      bookedBy: row.created_by || row.updated_by || "Staff",
    };
  }), [rows]);

  const days = useMemo(() => Array.from({ length: gridDays }, (_, i) => {
    const date = addDays(gridStart, i);
    const d = parseIso(date);
    return {
      date, dom: d.getUTCDate(),
      isToday: date === today, outside: date.slice(0, 7) !== monthStart.slice(0, 7),
      bookings: bookings.filter((b) => b.date === date).sort((a, b) => a.start - b.start),
    };
  }), [gridStart, gridDays, monthStart, today, bookings]);

  const monthHasBookings = days.some((d) => !d.outside && d.bookings.length > 0);
  const selected = bookings.find((b) => b.id === selectedId) || null;

  /* ── navigation ── */
  const goMonth = (nextStart) => {
    pendingSelect.current = null;
    setMonthStart(startOfMonth(nextStart));
  };

  /* ── mutations ── */
  async function change(booking, action) {
    if (busy) return;
    const ok = confirm(action === "complete" ? "Mark this appointment completed?" : "Cancel this appointment?");
    if (!ok) return;
    setBusy(true);
    try {
      await api.patch(`/staff/bookings/${booking.id}`, { action, updated_by: actor });
      toast(action === "complete" ? "Appointment completed" : "Appointment cancelled");
      await loadWeek(true);
      if (selectedId === booking.id) await loadHistory(booking.id);
      load?.();
    } catch (err) { if (err.status !== 401) toast(err.message, true); }
    finally { setBusy(false); }
  }

  async function submitModal(event) {
    event.preventDefault();
    if (busy || !modal) return;
    const form = new FormData(event.currentTarget);
    const when = `${form.get("date")}T${form.get("time")}:00+05:30`;
    setBusy(true);
    try {
      let saved;
      if (modal.mode === "edit") {
        saved = await api.patch(`/staff/bookings/${modal.booking.id}`, {
          action: "reschedule", appointment_at: when, updated_by: actor,
        });
        toast("Appointment rescheduled");
      } else if (modal.mode === "request") {
        saved = await api.post(`/staff/patients/${modal.request.patient_id}/bookings`, {
          appointment_at: when, updated_by: actor, source_callback_id: modal.request.id,
        });
        toast("Appointment confirmed");
      } else {
        saved = await api.post("/staff/bookings", {
          name: String(form.get("name") || "").trim(), phone: String(form.get("phone") || "").trim(),
          appointment_at: when, stage: form.get("stage"), updated_by: actor,
        });
        toast(saved.patient_created ? "Appointment added · new patient created" : "Appointment added");
      }
      setModal(null);
      const targetDate = istParts(saved.appointment_at).date;
      if (startOfMonth(targetDate) !== monthStart) {
        pendingSelect.current = saved.id;
        setMonthStart(startOfMonth(targetDate));
      } else {
        await loadWeek(true);
        setSelectedId(saved.id);
        await loadHistory(saved.id);
      }
      load?.();
    } catch (err) { if (err.status !== 401) toast(err.message, true); }
    finally { setBusy(false); }
  }

  const defaultDate = startOfMonth(today) === monthStart ? today : monthStart;

  return (
    <div className="cal-page">
      <div className="cal-toolbar">
        <div className="cal-nav">
          <button className="cal-icon-btn" aria-label="Previous month" onClick={() => goMonth(addMonths(monthStart, -1))}>
            <ChevronLeft size={17} />
          </button>
          <button className="cal-icon-btn" aria-label="Next month" onClick={() => goMonth(addMonths(monthStart, 1))}>
            <ChevronRight size={17} />
          </button>
          <button className="btn ghost sm" onClick={() => goMonth(todayIst())}>Today</button>
        </div>
        <div className="cal-title">
          <div className="cal-range">{MONTHS_LONG[parseIso(monthStart).getUTCMonth()]} {parseIso(monthStart).getUTCFullYear()}</div>
          <div className="cal-sub">Month view · appointment times in IST</div>
        </div>
        <div className="cal-toolbar-right">
          <button className="cal-icon-btn" aria-label="Refresh bookings" title="Refresh" disabled={loading} onClick={() => loadWeek()}>
            <RefreshCw size={15} className={loading ? "cal-spin" : ""} />
          </button>
          <button className="btn brand" onClick={() => setModal({ mode: "add" })}><Plus size={15} /> Add booking</button>
        </div>
      </div>

      {error && (
        <div className="cal-error" role="alert">
          <span>{error}</span>
          <button className="btn ghost sm" onClick={() => loadWeek()}>Retry</button>
        </div>
      )}

      <div className="cal-layout">
        <section className="cal-card" aria-label="Appointments calendar">
          <div className="cal-scroll">
            <div className="cal-month">
              <div className="cal-month-head">
                {DOW_SHORT.map((day) => <div key={day}>{day}</div>)}
              </div>
              <div className="cal-month-grid">
                {days.map((day) => (
                  <div key={day.date} className={"cal-month-day" + (day.isToday ? " today" : "") + (day.outside ? " outside" : "")}>
                    <span className="cal-month-date" aria-label={fmtBookingDate(day.date)}>{day.dom}</span>
                    {day.bookings.length > 0 && (
                      <div className="cal-month-events" aria-label={`Appointments on ${fmtBookingDate(day.date)}`} tabIndex={0}>
                        {day.bookings.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            className={`cal-month-booking ${b.status}${selectedId === b.id ? " selected" : ""}`}
                            aria-pressed={selectedId === b.id}
                            title={`${b.name} · ${fmtTime(b.start)} · ${STATUS_LABEL[b.status] || b.status}`}
                            onClick={() => setSelectedId((cur) => (cur === b.id ? null : b.id))}
                          >
                            <span className="cal-month-booking-time">{fmtTime(b.start)}</span>
                            <span className="cal-month-booking-name">{b.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {day.bookings.length > 2 && <div className="cal-month-more">{day.bookings.length} bookings · scroll</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {!loading && !error && !monthHasBookings && <div className="cal-empty-note">No bookings in this month.</div>}

          <div className="cal-foot">
            <div className="cal-legend">
              <span><i className="cal-dot confirmed" />Confirmed</span>
              <span><i className="cal-dot completed" />Completed</span>
              <span><i className="cal-dot cancelled" />Cancelled</span>
            </div>
            <span className="cal-foot-note">Click a booking to view details</span>
          </div>
        </section>

        <aside className="cal-side" aria-label="Booking details">
          {!selected ? (
            <div className="cal-side-card cal-placeholder">
              <span className="cal-placeholder-ico"><CalendarDays size={26} /></span>
              <h3>Select an appointment</h3>
              <p>Click a booking on the calendar to see the patient, time, stage, status and history.</p>
            </div>
          ) : (
            <div className="cal-side-card">
              <div className="cal-side-top">
                <span className="cal-kicker">Booking #{selected.id}</span>
                <button className="cal-x" aria-label="Close details" onClick={() => setSelectedId(null)}><X size={16} /></button>
              </div>
              <div className="cal-side-name">{selected.name}</div>
              <div className="cal-side-phone">{fmtPhone(selected.phone)}</div>
              <span className={`cal-status-pill ${selected.status}`}>{STATUS_LABEL[selected.status] || selected.status}</span>

              <div className="cal-facts">
                <div className="cal-fact">
                  <span><Clock size={12} /> Date and time</span>
                  <b>{fmtBookingDate(selected.date)}</b>
                  <b>{fmtTime(selected.start)} · IST</b>
                </div>
                <div className="cal-fact">
                  <span><UserRound size={12} /> Stage</span>
                  <b>{STAGE_LABEL[selected.stage] || selected.stage}</b>
                </div>
                <div className="cal-fact">
                  <span><CalendarPlus size={12} /> Booked by</span>
                  <b>{selected.bookedBy}</b>
                </div>
              </div>

              {selected.status === "confirmed" ? (
                <div className="cal-actions">
                  <button className="btn brand block" disabled={busy} onClick={() => setModal({ mode: "edit", booking: selected })}>
                    <RotateCcw size={14} /> Reschedule
                  </button>
                  <div className="cal-actions-row">
                    <button className="btn ghost" disabled={busy} onClick={() => change(selected, "complete")}>
                      <CheckCircle2 size={14} /> Completed
                    </button>
                    <button className="btn cal-danger" disabled={busy} onClick={() => change(selected, "cancel")}>
                      <XCircle size={14} /> Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <p className="cal-side-note">Only confirmed appointments can be rescheduled, completed or cancelled.</p>
              )}

              <p className="cal-side-note">Reminder calls are separate. Check Reminders before changing an appointment. The same exact time cannot be booked twice.</p>

              <div className="cal-history">
                <h4><History size={13} /> History</h4>
                {history?.id === selected.id && history.error ? <p className="cal-hist-note">{history.error}</p>
                  : !history || history.id !== selected.id || history.rows === null ? <p className="cal-hist-note">Loading history…</p>
                  : history.rows.length === 0 ? <p className="cal-hist-note">No history yet.</p>
                  : history.rows.map((item, i) => (
                    <div className="cal-hist-item" key={i}>
                      <span className="cal-hist-dot" />
                      <div>
                        <b>{label(item.action)}</b>
                        <span>{fmtStamp(item.created_at)} · {item.actor || "Staff"}</span>
                        {item.action === "reschedule" && item.previous_at && <span>Was {fmtStamp(item.previous_at)}</span>}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {!!requests?.length && (
            <div className="cal-side-card cal-requests">
              <h4><CalendarClock size={13} /> Pending appointment requests</h4>
              {requests.map((request) => (
                <div className="cal-req" key={request.id}>
                  <div className="cal-req-who">
                    <b>{request.name || "Unknown"}</b>
                    <span>{fmtPhone(request.phone)}</span>
                  </div>
                  <span className="cal-req-slot">Preferred: {request.preferred_slot_en || request.preferred_slot || "not specified"}</span>
                  {request.patient_id ? (
                    <button className="btn ghost sm" disabled={busy} onClick={() => setModal({ mode: "request", request })}>
                      Confirm appointment
                    </button>
                  ) : (
                    <span className="cal-req-note">Approve this caller as a patient first.</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      {modal && (
        <div className="overlay show" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) setModal(null); }}>
          <form className="modal-card cal-modal" onSubmit={submitModal}>
            <h2>{modal.mode === "edit" ? "Reschedule appointment"
              : modal.mode === "request" ? "Confirm appointment request" : "Add confirmed appointment"}</h2>
            <p className="modal-sub">
              {modal.mode === "edit"
                ? `Choose a new date and time for ${modal.booking.name}.`
                : modal.mode === "request"
                  ? "Enter the actual appointment time, not the preferred callback time. Confirming approves the request."
                  : "Confirms an appointment record only. It does not schedule a reminder call."}
            </p>
            {modal.mode === "request" && (
              <p className="cal-modal-who">
                <b>{modal.request.name || "Unknown"}</b> · {fmtPhone(modal.request.phone)} · Preferred: {modal.request.preferred_slot_en || modal.request.preferred_slot || "not specified"}
              </p>
            )}
            {modal.mode === "add" && (
              <>
                <label>Patient name<input className="field" name="name" placeholder="Patient full name" required /></label>
                <label>Phone number<input className="field" name="phone" type="tel" placeholder="+91 98765 43210" required /></label>
              </>
            )}
            <div className="row2">
              <label>Date
                <input className="field" type="date" name="date" required
                  defaultValue={modal.mode === "edit" ? modal.booking.date : defaultDate} />
              </label>
              <label>Time (IST)
                <input className="field" type="time" name="time" required
                  defaultValue={modal.mode === "edit"
                    ? `${pad(Math.floor(modal.booking.start / 60))}:${pad(modal.booking.start % 60)}` : "10:00"} />
              </label>
            </div>
            {modal.mode === "add" && (
              <label>Stage
                <select className="field" name="stage" defaultValue="opd">
                  <option value="opd">OPD</option>
                  <option value="pre_op">Pre-Op</option>
                  <option value="post_op">Post-Op</option>
                </select>
              </label>
            )}
            <p className="cal-modal-note">The same exact time cannot be booked twice. Appointment duration is not checked. Reminder calls are separate.</p>
            <div className="modal-actions">
              <button type="button" className="btn ghost" disabled={busy} onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn brand" disabled={busy}>
                {busy ? "Saving…" : modal.mode === "edit" ? "Save new time" : modal.mode === "request" ? "Confirm appointment" : "Save appointment"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
