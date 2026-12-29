import { useState } from "react";
import {
  Ban, CalendarDays, CheckCircle2, History, Pencil,
  PhoneCall, Trash2, Upload, UserPlus,
} from "lucide-react";
import { useDash } from "../context.js";
import { fmtDateTime, fmtPhone, label } from "../utils.js";
import OutboundHistory from "./OutboundHistory.jsx";

const actor = (panel) => panel === "doctor" ? "Dr. Pushpak Samal" : "Clinic Assistant";

/** ISO timestamp -> value for <input type="datetime-local"> in India time. */
const inputTime = (value) => value
  ? new Date(new Date(value).getTime() + 330 * 60000).toISOString().slice(0, 16)
  : "";

function ReminderForm({ reminder, patients, panel, onSave, onCancel }) {
  const [patientId, setPatientId] = useState(String(reminder?.patient_id || ""));
  const selected = patients.find((p) => String(p.id) === patientId);
  const locked = Boolean(patientId);
  const [language, setLanguage] = useState(reminder?.language || selected?.preferred_language || "");
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    if (!confirm("Save this reminder? Eligible reminders may place real calls.")) return;
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const age = selected ? (selected.age ?? null) : (f.age ? Number(f.age) : null);
    const dob = selected ? (selected.date_of_birth || null) : (f.date_of_birth || null);
    if (!selected && age == null && !dob) { alert("Enter an age or a date of birth."); return; }
    const body = {
      name: selected?.full_name || f.name,
      phone: selected?.phone_number || f.phone,
      date_of_birth: dob,
      appointment_at: f.appointment_at + ":00+05:30",
      scheduled_call_at: f.scheduled_call_at + ":00+05:30",
      reminder_message: f.reminder_message,
      age,
      injury_details: f.injury_details || null,
      language: language || null,
      consent: true,
      patient_id: patientId ? Number(patientId) : null,
      stage: reminder?.stage || "opd",
      updated_by: actor(panel),
    };
    setSaving(true);
    try {
      const ok = await onSave(reminder ? "put" : "post",
        reminder ? `/appointments/${reminder.id}` : "/appointments", body);
      if (ok) onCancel();
    } finally {
      setSaving(false);
    }
  }

  return <div className="overlay show"><form className="modal-card" onSubmit={submit}>
    <h2>{reminder ? "Edit reminder" : "New outbound reminder"}</h2>
    <p className="modal-sub">
      Choose an existing patient, or enter a new one below: the patient record is created automatically.
      The reminder is called at the call time you set.
    </p>

    <label htmlFor="rem-patient">Patient</label>
    <select id="rem-patient" className="field" value={patientId} disabled={Boolean(reminder?.patient_id)}
      onChange={(e) => {
        const id = e.target.value;
        setPatientId(id);
        const p = patients.find((x) => String(x.id) === id);
        if (p?.preferred_language) setLanguage(p.preferred_language);
      }}>
      <option value="">New patient (enter details below)</option>
      {patients.map((p) => <option key={p.id} value={p.id} disabled={p.call_opted_out || !p.reminder_consent}>
        {p.full_name} · {fmtPhone(p.phone_number)}{p.call_opted_out || !p.reminder_consent ? " (no reminder consent)" : ""}
      </option>)}
    </select>

    <div className="row2">
      <div><label htmlFor="rem-name">Name</label>
        <input id="rem-name" key={"name-" + patientId} className="field" name="name" maxLength={200}
          defaultValue={selected?.full_name || reminder?.name || ""} readOnly={locked} required /></div>
      <div><label htmlFor="rem-phone">Phone</label>
        <input id="rem-phone" key={"phone-" + patientId} className="field" name="phone" maxLength={30}
          defaultValue={selected?.phone_number || reminder?.phone || ""} placeholder="+91..." readOnly={locked} required /></div>
    </div>
    <label htmlFor="rem-dob">Date of birth {locked ? "" : "(optional — when given, the age is calculated from it)"}</label>
    <input id="rem-dob" key={"dob-" + patientId} className="field" name="date_of_birth" type="date"
      defaultValue={selected?.date_of_birth || ""} readOnly={locked} />

    <div className="row2">
      <div><label htmlFor="rem-appointment">Appointment date and time (IST)</label>
        <input id="rem-appointment" className="field" name="appointment_at" type="datetime-local"
          defaultValue={inputTime(reminder?.appointment_at)} required /></div>
      <div><label htmlFor="rem-call">Call date and time (IST)</label>
        <input id="rem-call" className="field" name="scheduled_call_at" type="datetime-local"
          defaultValue={inputTime(reminder?.scheduled_call_at)} required /></div>
    </div>

    <div className="row2">
      <div><label htmlFor="rem-age">Age {locked ? "" : "(required if no date of birth)"}</label>
        <input id="rem-age" key={"age-" + patientId} className="field" name="age" type="number" min="0" max="120"
          defaultValue={selected?.age ?? reminder?.age ?? ""} readOnly={locked} /></div>
      <div><label htmlFor="rem-injury">Injury details (optional)</label>
        <input id="rem-injury" className="field" name="injury_details"
          defaultValue={reminder?.injury_details || ""} /></div>
    </div>

    <label htmlFor="rem-message">Doctor&rsquo;s reminder message</label>
    <textarea id="rem-message" className="field" name="reminder_message" rows={3} maxLength={4000}
      defaultValue={reminder?.reminder_message || ""} required />

    <label htmlFor="rem-lang">Language</label>
    <select id="rem-lang" className="field" value={language} onChange={(e) => setLanguage(e.target.value)}>
      <option value="">Default</option><option value="en">English</option>
      <option value="hi">Hindi</option><option value="or">Odia</option>
    </select>

    <label className="check"><input type="checkbox" required /> Patient consented to reminder calls</label>
    <div className="modal-actions">
      <button type="button" className="btn ghost" onClick={onCancel} disabled={saving}>Cancel</button>
      <button className="btn brand" disabled={saving}>
        {saving ? "Saving…" : reminder ? "Save changes" : "Save reminder"}
      </button>
    </div>
  </form></div>;
}

export default function OutboundView() {
  const { api, data, toast, load, callNow, callingId, panel } = useDash();
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0); // changing the key clears the <input type="file">
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);
  const [form, setForm] = useState(null);       // null | { reminder? }
  const [history, setHistory] = useState(null); // { name, rows, error, request }
  const rows = data.reminders || [];
  const patients = data.patients || [];

  async function importReminders() {
    if (!file || importing) return;
    if (!confirm("Import these appointments? Eligible patients may be called automatically during calling hours.")) return;
    const formData = new FormData();
    formData.append("file", file);
    setImporting(true);
    setResult(null);
    try {
      setResult(await api.post("/appointments/import", formData));
      setFile(null);
      setFileKey((k) => k + 1);
      toast("Import complete. Check imported and skipped rows.");
      await load();
    } catch (err) {
      if (err.status !== 401) toast(err.message, true);
    } finally {
      setImporting(false);
    }
  }

  async function saveReminder(method, path, body) {
    try {
      await api[method](path, body);
      toast(method === "put" ? "Reminder updated" : "Reminder saved");
      await load();
      return true;
    } catch (err) {
      if (err.status !== 401) toast(err.message, true);
      return false;
    }
  }

  async function removeReminder(reminder, hard) {
    if (!confirm(hard
      ? "Permanently delete this reminder?\n\nThis cannot be undone."
      : "Cancel this reminder?\n\nThe call history is kept.")) return;
    const query = `${hard ? "hard=true&" : ""}updated_by=${encodeURIComponent(actor(panel))}`;
    try {
      await api.delete(`/appointments/${reminder.id}?${query}`);
      toast(hard ? "Reminder deleted" : "Reminder cancelled");
      await load();
    } catch (err) {
      if (err.status !== 401) toast(err.message, true);
    }
  }

  async function showHistory(reminder) {
    const request = {};
    setHistory({ name: reminder.name, rows: null, request });
    try {
      const calls = await api.get(`/appointments/${reminder.id}/calls`);
      setHistory((current) => current?.request === request
        ? { ...current, rows: Array.isArray(calls) ? calls : [], request: null } : current);
    } catch (err) {
      if (err.status === 401) return;
      setHistory((current) => current?.request === request
        ? { ...current, rows: [], error: err.message, request: null } : current);
    }
  }

  const skipped = result?.skipped || [];

  return (
    <>
      <div className="outbound-notice">
        <b>Testing notice:</b> verify the server address before saving or importing; it may be production.
        Scheduled reminders may trigger real calls when outbound is enabled.
      </div>

      <div className="outbound-grid">
        <div className="card outbound-card">
          <div className="outbound-kicker">01 · Import</div>
          <div className="outbound-head">
            <div>
              <h2>Upload an Excel sheet</h2>
              <p className="outbound-sub">
                Required columns: <b>name, phone, age, date, time, call date, call time, reminder message</b>.
                Optional: date of birth, injury, language and consent. Each row needs an age or a date of birth;
                when a date of birth is given, the age is derived from it. Dates and times are interpreted in India time.
                Each row creates or reuses the patient automatically.
              </p>
            </div>
            <span className="outbound-pill ready">Available</span>
          </div>
          <div className="outbound-file">
            <label htmlFor="reminderFile">Excel file (.xlsx)</label>
            <input key={fileKey} id="reminderFile" type="file" accept=".xlsx" disabled={importing}
                   onChange={(e) => { setFile(e.target.files[0] || null); setResult(null); }} />
            <p>{file ? <>Selected: <b>{file.name}</b></> : "Choose a file to import."}</p>
          </div>
          <div className="outbound-actions">
            <button className="btn brand" disabled={!file || importing} onClick={importReminders}>
              <Upload size={15} /> {importing ? "Importing…" : "Import appointments"}
            </button>
          </div>
          {result && (
            <div className="outbound-results">
              <b>Imported: {result.imported}</b>
              {result.created_patients != null && <> · New patients created: {result.created_patients}</>}
              {result.linked != null && <> · Linked to a patient: {result.linked}</>}
              {" "}· Skipped: {skipped.length}
              {skipped.length > 0 && (
                <ul>{skipped.map((s, i) => <li key={i}>Row {s.row}: {s.reason}</li>)}</ul>
              )}
            </div>
          )}
        </div>

        <div className="card outbound-card">
          <div className="outbound-kicker">02 · Manual entry</div>
          <div className="outbound-head">
            <div>
              <h2>Add a reminder</h2>
              <p className="outbound-sub">Create an individual reminder without uploading a sheet.</p>
            </div>
            <span className="outbound-pill ready">Available</span>
          </div>
          <ul className="outbound-list">
            <li><UserPlus size={14} /> Pick an existing patient or create a new one</li>
            <li><CalendarDays size={14} /> Appointment and call date and time</li>
            <li><CheckCircle2 size={14} /> Doctor&rsquo;s reminder message and consent</li>
          </ul>
          <button className="btn ghost" onClick={() => setForm({})}><UserPlus size={15} /> Add patient</button>
        </div>
      </div>

      <div className="card outbound-table">
        <div className="outbound-table-head">
          <div className="outbound-head">
            <div>
              <div className="outbound-kicker">03 · Patient list</div>
              <h2>Appointments</h2>
              <p className="outbound-sub">Showing {rows.length} records from the selected server (up to 100).</p>
            </div>
            <span className="outbound-pill">{rows.length} shown</span>
          </div>
        </div>
        {rows.length ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Patient</th><th>Appointment (IST)</th><th>Call time (IST)</th><th>Status</th><th>Outcome</th><th>Attempts</th><th>Actions</th></tr></thead>
              <tbody>
                {rows.map((r) => {
                  const busy = r.status === "calling";
                  const cancelled = r.status === "cancelled";
                  return <tr key={r.id}>
                    <td><div className="t-name">{r.name || "Unknown"}</div><div className="sub">{fmtPhone(r.phone)}</div></td>
                    <td>{fmtDateTime(r.appointment_at)}</td>
                    <td>{fmtDateTime(r.scheduled_call_at)}</td>
                    <td><span className={"badge " + r.status}>{label(r.status)}</span></td>
                    <td>{r.outcome ? <span className={"badge " + r.outcome}>{label(r.outcome)}</span> : "–"}</td>
                    <td>{r.attempts ?? 0}</td>
                    <td className="actions-cell">
                      <button className="btn brand sm" disabled={busy || cancelled || callingId === r.id}
                              onClick={() => callNow(r.id)}><PhoneCall size={14} /> Call now</button>{" "}
                      <button className="btn ghost sm" onClick={() => showHistory(r)}><History size={14} /> History</button>{" "}
                      {!busy && !cancelled && <button className="btn ghost sm" onClick={() => setForm({ reminder: r })}>
                        <Pencil size={14} /> Edit</button>}{" "}
                      {!busy && !cancelled && <button className="btn ghost sm" onClick={() => removeReminder(r, false)}>
                        <Ban size={14} /> Cancel</button>}{" "}
                      {(r.attempts ?? 0) === 0 && !r.has_history && !busy && !cancelled && <button className="btn decline sm" onClick={() => removeReminder(r, true)}>
                        <Trash2 size={14} /> Delete</button>}
                    </td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
        ) : <p className="loading">No appointments yet.</p>}
        <div className="outbound-foot">
          Call now places a real call immediately, even outside the usual schedule. Editing a called reminder resets it
          to Pending so the new call time is used. Cancel keeps the call history; Delete only works for a reminder that
          was never called. A reminder is marked Completed only after the patient&rsquo;s answer is saved. The Doctor
          panel switch is not separate access control.
        </div>
      </div>

      {history && <OutboundHistory key={history.request ? "loading" : "loaded"} name={history.name}
        rows={history.rows} error={history.error} onClose={() => setHistory(null)} />}

      {form && <ReminderForm reminder={form.reminder} patients={patients} panel={panel}
        onSave={saveReminder} onCancel={() => setForm(null)} />}
    </>
  );
}
