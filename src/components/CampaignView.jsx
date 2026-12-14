import { useEffect, useMemo, useState } from "react";
import { Ban, CalendarClock, Megaphone, Send, Users } from "lucide-react";
import { useDash } from "../context.js";
import { fmtDateTime, fmtPhone, label } from "../utils.js";

/** datetime-local value -> ISO with India offset, or "" */
const toIso = (value) => value ? value + ":00+05:30" : "";
const actor = (panel) => panel === "doctor" ? "Dr. Pushpak Samal" : "Clinic Assistant";

const STAGES = [["opd", "OPD"], ["pre_op", "Pre-op"], ["post_op", "Post-op"]];
const stageLabel = (value) => Object.fromEntries(STAGES)[value] || label(value);
const BUCKET_LABELS = {
  eligible: "Eligible",
  opted_out: "Opted out",
  no_consent: "No consent",
  duplicate: "Duplicate",
  already_scheduled: "Already scheduled",
  excluded: "Excluded",
};

/**
 * Bulk reminder campaign: pick many patients, see who is eligible BEFORE anything is
 * scheduled, then create all reminders at once. Cancelling the campaign cancels its
 * pending reminders.
 */
export default function CampaignView() {
  const { api, toast, data, panel } = useDash();
  const patients = data.patients || [];

  const [stage, setStage] = useState("opd");
  const [picked, setPicked] = useState([]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [language, setLanguage] = useState("");
  const [appointmentAt, setAppointmentAt] = useState("");
  const [callAt, setCallAt] = useState("");
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [campaigns, setCampaigns] = useState([]);

  const stagePatients = useMemo(
    () => patients.filter((p) => (p.stage || "opd") === stage),
    [patients, stage]
  );
  const allPicked = stagePatients.length > 0 && stagePatients.every((p) => picked.includes(p.id));

  async function loadCampaigns() {
    try { setCampaigns(await api.get("/campaigns?limit=50")); }
    catch (err) { if (err.status !== 401) toast(err.message, true); }
  }
  useEffect(() => { loadCampaigns(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function changeStage(next) {
    setStage(next);
    setPicked([]);
    setPreview(null);
  }

  function toggle(id) {
    setPreview(null);
    setPicked((cur) => cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);
  }

  function toggleAll() {
    setPreview(null);
    setPicked(allPicked ? [] : stagePatients.map((p) => p.id));
  }

  function checkInputs(needMessage) {
    if (!picked.length) { toast("Select at least one patient.", true); return false; }
    if (!appointmentAt || !callAt) { toast("Set the appointment and call date/time.", true); return false; }
    if (needMessage && !message.trim()) { toast("Write the reminder message.", true); return false; }
    if (needMessage && !name.trim()) { toast("Give the campaign a name.", true); return false; }
    return true;
  }

  async function runPreview() {
    if (!checkInputs(false)) return;
    setBusy(true);
    try {
      setPreview(await api.post("/campaigns/preview", {
        stage, patient_ids: picked, appointment_at: toIso(appointmentAt),
      }));
    } catch (err) {
      if (err.status !== 401) toast(err.message, true);
    } finally { setBusy(false); }
  }

  async function schedule() {
    if (!checkInputs(true)) return;
    if (!preview) { toast("Run Preview first.", true); return; }
    if (!preview.counts.eligible) { toast("No eligible reminders to schedule.", true); return; }
    const skipped = Object.entries(preview.counts)
      .filter(([key, count]) => key !== "eligible" && count > 0)
      .map(([key, count]) => `${count} ${(BUCKET_LABELS[key] || label(key)).toLowerCase()}`)
      .join(" · ");
    if (!confirm(
      `Schedule ${preview.counts.eligible} reminder call(s)?` +
      (skipped ? `\n\nSkipped: ${skipped}.` : "") +
      "\n\nThey may place real calls at the set time."
    )) return;
    setBusy(true);
    try {
      const res = await api.post("/campaigns", {
        name: name.trim(),
        stage,
        patient_ids: picked,
        appointment_at: toIso(appointmentAt),
        scheduled_call_at: toIso(callAt),
        reminder_message: message.trim(),
        language: language || null,
        created_by: actor(panel),
      });
      toast(`Campaign scheduled · ${res.created} reminder(s)` +
        (res.skipped ? ` · ${res.skipped} skipped` : ""));
      setPreview(null); setPicked([]); setName("");
      await loadCampaigns();
    } catch (err) {
      if (err.status !== 401) toast(err.message, true);
    } finally { setBusy(false); }
  }

  async function cancel(campaign) {
    if (!confirm(`Cancel campaign "${campaign.name}"? Its pending reminders will be cancelled.`)) return;
    try {
      await api.post(`/campaigns/${campaign.id}/cancel`, { updated_by: actor(panel) });
      toast("Campaign cancelled");
      await loadCampaigns();
    } catch (err) {
      if (err.status !== 401) toast(err.message, true);
    }
  }

  return (
    <>
      <div className="card outbound-card">
        <div className="outbound-kicker">Bulk scheduling</div>
        <div className="outbound-head">
          <div>
            <h2><Megaphone size={18} /> New campaign</h2>
            <p className="outbound-sub">
              Select patients, preview who can be called, then schedule all reminders at once.
              Nothing is saved until you press Schedule.
            </p>
          </div>
          <span className="outbound-pill">{picked.length} selected</span>
        </div>

        <div className="row2">
          <label>Stage
            <select className="field" value={stage} onChange={(e) => changeStage(e.target.value)}>
              {STAGES.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
            </select>
          </label>
          <label>Campaign name
            <input className="field" value={name} onChange={(e) => setName(e.target.value)}
                   placeholder={`${label(stage)} reminders`} />
          </label>
        </div>

        <div className="row2">
          <label>Appointment date &amp; time (India)
            <input className="field" type="datetime-local" value={appointmentAt}
                   onChange={(e) => { setAppointmentAt(e.target.value); setPreview(null); }} />
          </label>
          <label>Call date &amp; time (India)
            <input className="field" type="datetime-local" value={callAt}
                   onChange={(e) => { setCallAt(e.target.value); setPreview(null); }} />
          </label>
        </div>

        <label>Reminder message
          <textarea className="field" rows={2} value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="What the bot should say about this appointment." />
        </label>

        <div className="row2">
          <label>Language
            <select className="field" value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="">Patient preference</option>
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="or">Odia</option>
            </select>
          </label>
          <div />
        </div>

        <div className="campaign-patient-head">
          <div>
            <b><Users size={15} /> {stageLabel(stage)} patients</b>
            <p className="outbound-sub">{stagePatients.length} patient(s) in this stage.</p>
          </div>
          <button className="btn ghost sm" onClick={toggleAll} disabled={!stagePatients.length}>
            {allPicked ? "Clear all" : "Select all"}
          </button>
        </div>

        <div className="campaign-list">
          {stagePatients.length === 0 && <p className="outbound-sub">No patients in this stage.</p>}
          {stagePatients.map((p) => (
            <label key={p.id} className="campaign-pick">
              <input type="checkbox" checked={picked.includes(p.id)} onChange={() => toggle(p.id)} />
              <span className="campaign-pick-name">{p.full_name || "Unknown"}</span>
              <span className="campaign-pick-phone">{fmtPhone(p.phone_number)}</span>
              {p.call_opted_out && <span className="badge declined">Opted out</span>}
              {!p.reminder_consent && <span className="badge declined">No consent</span>}
            </label>
          ))}
        </div>

        <div className="outbound-actions">
          <button className="btn ghost" onClick={runPreview} disabled={busy}>
            <CalendarClock size={15} /> {busy ? "Checking…" : "Preview"}
          </button>
          <button className="btn brand" onClick={schedule} disabled={busy || !preview}>
            <Send size={15} /> Schedule {preview ? `(${preview.counts.eligible})` : ""}
          </button>
        </div>

        {preview && (
          <div className="outbound-results">
            <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginBottom: 8 }}>
              {Object.entries(preview.counts).map(([key, count]) => (
                <span key={key}><b>{count}</b> {BUCKET_LABELS[key] || label(key)}</span>
              ))}
            </div>
            {Object.entries(preview.buckets).map(([key, rows]) => (
              key !== "eligible" && rows.length > 0 && (
                <div key={key}>
                  <b>{BUCKET_LABELS[key] || label(key)}:</b>
                  <ul>{rows.map((r) => (
                    <li key={`${key}-${r.patient_id}`}>
                      {r.name || `#${r.patient_id}`} · {r.reason || "not eligible"}
                    </li>
                  ))}</ul>
                </div>
              )
            ))}
          </div>
        )}
      </div>

      <div className="card outbound-table">
        <div className="outbound-table-head">
          <div className="outbound-head">
            <div>
              <div className="outbound-kicker">History</div>
              <h2>Campaigns</h2>
              <p className="outbound-sub">Bulk reminder batches and their progress.</p>
            </div>
            <span className="outbound-pill">{campaigns.length} shown</span>
          </div>
        </div>
        {campaigns.length ? (
          <div className="table-wrap">
            <table>
              <thead><tr>
                <th>Name</th><th>Stage</th><th>Appointment</th><th>Call at</th>
                <th>Status</th><th>Eligible</th><th>Progress</th><th />
              </tr></thead>
              <tbody>
                {campaigns.map((c) => (
                  <tr key={c.id}>
                    <td>{c.name}<div className="sub">{c.created_by || "—"}</div></td>
                    <td>{stageLabel(c.stage)}</td>
                    <td>{fmtDateTime(c.appointment_at)}</td>
                    <td>{fmtDateTime(c.scheduled_call_at)}</td>
                    <td><span className={"badge " + c.status}>{label(c.status)}</span></td>
                    <td>{c.counts.eligible}</td>
                    <td className="sub">
                      {Object.entries(c.progress || {}).map(([s, n]) => `${label(s)}: ${n}`).join(" · ") || "—"}
                    </td>
                    <td className="actions-cell">
                      {c.status === "active" && (
                        <button className="btn decline sm" onClick={() => cancel(c)}>
                          <Ban size={14} /> Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="campaign-empty">No campaigns yet.</div>}
      </div>
    </>
  );
}
