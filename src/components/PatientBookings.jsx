import { useCallback, useEffect, useState } from "react";
import { CalendarPlus, History, Pencil, XCircle, CheckCircle2 } from "lucide-react";
import { useDash } from "../context.js";
import { label } from "../utils.js";

const toInput = (value) => value
  ? new Date(new Date(value).getTime() + 330 * 60000).toISOString().slice(0, 16)
  : "";
const actor = (panel) => panel === "doctor" ? "Dr. Pushpak Samal" : "Clinic Assistant";
const bookingDate = (value) => value ? new Date(value).toLocaleString("en-IN", {
  day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  hour12: true, timeZone: "Asia/Kolkata",
}) : "–";

export default function PatientBookings({ patient, stage }) {
  const { api, panel, toast, go, refreshPatientProfile } = useDash();
  const [rows, setRows] = useState(null);
  const [requests, setRequests] = useState(null);
  const [error, setError] = useState("");
  const [editor, setEditor] = useState(null);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState(null);

  const refresh = useCallback(async () => {
    setError("");
    try {
      const [bookings, pending] = await Promise.all([
        api.get(`/staff/patients/${patient.id}/bookings`),
        api.get(`/staff/patients/${patient.id}/booking-requests`),
      ]);
      setRows(bookings); setRequests(pending);
    }
    catch (err) {
      setRows(null); setRequests(null);
      if (err.status !== 401) setError(err.message || "Could not load appointments.");
    }
  }, [api, patient.id]);
  useEffect(() => {
    let active = true;
    setRows(null); setRequests(null); setError(""); setHistory(null); setEditor(null);
    Promise.all([
      api.get(`/staff/patients/${patient.id}/bookings`),
      api.get(`/staff/patients/${patient.id}/booking-requests`),
    ])
      .then(([bookings, pending]) => { if (active) { setRows(bookings); setRequests(pending); } })
      .catch((err) => { if (active && err.status !== 401) setError(err.message || "Could not load appointments."); });
    return () => { active = false; };
  }, [api, patient.id]);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const when = new FormData(event.currentTarget).get("appointment_at");
    if (!when || !confirm(
      "Has the patient agreed to this time? This confirms an appointment but does not schedule a reminder call."
    )) return;
    setBusy(true);
    try {
      if (editor.id) {
        await api.patch(`/staff/bookings/${editor.id}`, {
          action: "reschedule", appointment_at: `${when}:00+05:30`, updated_by: actor(panel),
        });
      } else {
        await api.post(`/staff/patients/${patient.id}/bookings`, {
          appointment_at: `${when}:00+05:30`, stage, updated_by: actor(panel),
          ...(editor.sourceCallbackId ? { source_callback_id: editor.sourceCallbackId } : {}),
        });
      }
      setEditor(null); setHistory(null); toast(editor.id ? "Appointment rescheduled" : "Appointment confirmed");
      await refresh();
      if (editor.sourceCallbackId) await refreshPatientProfile(patient.id);
    } catch (err) { if (err.status !== 401) toast(err.message, true); }
    finally { setBusy(false); }
  }

  async function change(row, action) {
    if (busy || !confirm(`${action === "complete" ? "Mark this appointment completed" : "Cancel this appointment"}?`)) return;
    setBusy(true);
    try {
      await api.patch(`/staff/bookings/${row.id}`, { action, updated_by: actor(panel) });
      setHistory(null);
      toast(action === "complete" ? "Appointment completed" : "Appointment cancelled");
      await refresh();
    } catch (err) { if (err.status !== 401) toast(err.message, true); }
    finally { setBusy(false); }
  }

  async function showHistory(row) {
    if (history?.id === row.id) { setHistory(null); return; }
    setHistory({ id: row.id, rows: null });
    try {
      const events = await api.get(`/staff/bookings/${row.id}/history`);
      setHistory((old) => old?.id === row.id ? { id: row.id, rows: events } : old);
    } catch (err) {
      if (err.status !== 401) setHistory((old) => old?.id === row.id ? { id: row.id, error: err.message } : old);
    }
  }

  return (
    <div className="section-card">
      <div className="section-head">
        <h3>Appointments</h3><span className="spacer" />
        <button className="btn ghost sm" onClick={() => setEditor({})} disabled={busy}>
          <CalendarPlus size={15} /> Add appointment
        </button>
      </div>
      <p className="section-note">Record confirmed visits only. Reminder calls are managed separately.</p>
      {!!requests?.length && <div className="patient-booking-requests">
        <div className="patient-booking-requests-title">
          <b>{requests.length} pending appointment request{requests.length === 1 ? "" : "s"}</b>
          <span>Not booked</span>
        </div>
        {requests.map((request) => <div className="patient-booking-request" key={request.id}>
          <div>
            <span>Callback preference</span>
            <strong>{request.preferred_slot_en || request.preferred_slot || "Not specified"}</strong>
            {request.preferred_slot_en && request.preferred_slot && request.preferred_slot !== request.preferred_slot_en &&
              <span>Original: {request.preferred_slot}</span>}
          </div>
          <button className="btn ghost sm" disabled={busy} onClick={() => setEditor({ sourceCallbackId: request.id })}>
            Confirm appointment
          </button>
        </div>)}
        <button className="btn ghost sm" onClick={() => go("clinic", "callbacks")}>Open callbacks</button>
        {requests.length === 100 && <p>Showing the latest 100 requests.</p>}
      </div>}
      {error && <p className="inline-error" role="alert">{error} <button className="btn ghost sm" onClick={refresh}>Retry</button></p>}
      {!error && rows === null && <p className="section-note">Loading appointments…</p>}
      {rows?.length === 0 && <p className="section-note">No confirmed appointments recorded yet.</p>}
      {!!rows?.length && <div className="table-wrap"><table className="mini-table">
        <thead><tr><th>ID</th><th>Date and time (IST)</th><th>Stage</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.id}>
          <td>#{row.id}</td><td>{bookingDate(row.appointment_at)}</td><td>{label(row.stage)}</td>
          <td><span className={"badge " + row.status}>{label(row.status)}</span></td>
          <td><div className="actions-cell">
            {row.status === "confirmed" && <>
              <button className="btn ghost sm" disabled={busy} onClick={() => setEditor(row)}><Pencil size={14} /> Reschedule</button>
              <button className="btn ghost sm" disabled={busy} onClick={() => change(row, "complete")}><CheckCircle2 size={14} /> Done</button>
              <button className="btn decline sm" disabled={busy} onClick={() => change(row, "cancel")}><XCircle size={14} /> Cancel</button>
            </>}
            <button className="btn ghost sm" onClick={() => showHistory(row)}><History size={14} /> History</button>
          </div></td>
        </tr>)}</tbody>
      </table></div>}
      {history && <div className="stage-note">
        <b>Appointment #{history.id} history</b>
        {history.error ? <p>{history.error}</p> : history.rows === null ? <p>Loading…</p>
          : history.rows.map((item, i) => <div key={i}>
            {label(item.action)} · {bookingDate(item.appointment_at)} · {item.actor || "Staff"} · changed {bookingDate(item.created_at)}
            {item.previous_at && item.action === "reschedule" ? ` · previously ${bookingDate(item.previous_at)}` : ""}
          </div>)}
      </div>}
      {editor && <div className="overlay show"><form className="modal-card" onSubmit={submit}>
        <h2>{editor.id ? "Reschedule appointment" : editor.sourceCallbackId ? "Confirm appointment request" : "Add confirmed appointment"}</h2>
        <p className="modal-sub">Confirm the time with the patient first. This does not schedule or change reminder calls; check existing reminders separately.</p>
        {editor.sourceCallbackId && <p className="section-note">Enter the actual appointment time, not the preferred callback time.</p>}
        <label htmlFor="booking-time">Appointment date and time (IST)</label>
        <input id="booking-time" className="field" type="datetime-local" name="appointment_at"
          defaultValue={toInput(editor.appointment_at)} required />
        <p className="section-note">The same exact time cannot be booked twice. Appointment duration is not checked.</p>
        <div className="modal-actions">
          <button type="button" className="btn ghost" disabled={busy} onClick={() => setEditor(null)}>Cancel</button>
          <button className="btn brand" disabled={busy}>{busy ? "Saving…" : "Save appointment"}</button>
        </div>
      </form></div>}
    </div>
  );
}
