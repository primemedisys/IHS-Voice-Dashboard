import { useState } from "react";
import { useDash } from "../context.js";
import { fmtDateTime, fmtPhone, label } from "../utils.js";

export default function OutboundView() {
  const { api, data, toast, load, callNow, callingId } = useDash();
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0); // changing the key clears the <input type="file">
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);
  const rows = data.reminders || [];

  async function importReminders() {
    if (!file || importing) return;
    if (!confirm("Import these appointments? Eligible patients may be called automatically during calling hours.")) return;
    const form = new FormData();
    form.append("file", file);
    setImporting(true);
    setResult(null);
    try {
      setResult(await api.post("/appointments/import", form));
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

  const skipped = result?.skipped || [];

  return (
    <>
      <div className="outbound-notice">
        <b>Testing notice:</b> Imported appointments may trigger real calls automatically.
        The current system uses an appointment time, not a doctor-selected call time. Age, injury and custom messages are not saved.
        Verify the server address before importing; it may be production.
      </div>

      <div className="outbound-grid">
        <div className="card outbound-card">
          <div className="outbound-kicker">01 · Import</div>
          <div className="outbound-head">
            <div>
              <h2>Upload an Excel sheet</h2>
              <p className="outbound-sub">
                Add multiple appointments at once. Required columns: <b>name, phone, date, time</b>.
                Optional: language and consent. Dates and times are interpreted in India time.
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
              {importing ? "Importing…" : "Import appointments"}
            </button>
          </div>
          {result && (
            <div className="outbound-results">
              <b>Imported: {result.imported}</b> · Skipped: {skipped.length}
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
              <h2>Add a patient</h2>
              <p className="outbound-sub">Create an individual reminder without uploading a sheet.</p>
            </div>
            <span className="outbound-pill">Coming soon</span>
          </div>
          <ul className="outbound-list">
            <li>Patient name and phone</li><li>Injury and doctor’s reminder</li><li>Preferred call date and time</li>
          </ul>
          <button className="btn ghost" disabled title="Manual entry requires backend support">＋ Add patient</button>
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
              <thead><tr><th>Patient</th><th>Appointment (IST)</th><th>Status</th><th>Attempts</th><th>Actions</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td><div className="t-name">{r.name || "Unknown"}</div><div className="sub">{fmtPhone(r.phone)}</div></td>
                    <td>{fmtDateTime(r.appointment_at)}</td>
                    <td><span className={"badge " + r.status}>{label(r.status)}</span></td>
                    <td>{r.attempts ?? 0}</td>
                    <td className="actions-cell">
                      <button className="btn brand sm" disabled={r.status === "calling" || callingId === r.id} onClick={() => callNow(r.id)}>📞 Call now</button>{" "}
                      <button className="btn ghost sm" disabled title="Editing requires backend support">Edit · soon</button>{" "}
                      <button className="btn ghost sm" disabled title="Deletion requires backend support">Delete · soon</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p style={{ padding: "0 22px 8px" }}>No appointments yet.</p>}
        <div className="outbound-foot">Call now places a real call immediately, even outside the usual schedule. The doctor panel switch is not separate access control.</div>
      </div>

      <div className="outbound-future">
        {[
          ["Scheduled call time", "Call at or after the time selected by the doctor."],
          ["Doctor’s reminder", "Include the intended message and injury details."],
          ["Call history & transcripts", "Review outbound conversations and summaries."],
        ].map(([t, s]) => (
          <div key={t} className="card outbound-future-item">
            <span className="outbound-pill">Coming soon</span><b>{t}</b><span className="outbound-sub">{s}</span>
          </div>
        ))}
      </div>
    </>
  );
}
