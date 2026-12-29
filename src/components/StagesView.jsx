import { useCallback, useEffect, useState } from "react";
import { Ban, History, Pencil, PhoneCall, Plus, Trash2 } from "lucide-react";
import { DashContext, useDash } from "../context.js";
import { ageLabel, fmtDateTime, fmtDob, fmtPhone, initials, label, matchesSearch } from "../utils.js";
import PatientsStageView from "./PatientsStageView.jsx";
import PatientCategoryTags from "./PatientCategoryTags.jsx";
import InboundView from "./InboundView.jsx";
import OutboundHistory from "./OutboundHistory.jsx";
import CallbackIssue from "./CallbackIssue.jsx";

const actor = (panel) => panel === "doctor" ? "Dr. Pushpak Samal" : "Clinic Assistant";

function Field({ name, title, value, type = "text", required = false, area = false, autoFocus = false, maxLength }) {
  return <><label htmlFor={"edit-" + name}>{title}</label>
    {area ? <textarea id={"edit-" + name} className="field" name={name} defaultValue={value ?? ""} required={required} autoFocus={autoFocus} maxLength={maxLength} />
      : <input id={"edit-" + name} className="field" name={name} type={type} defaultValue={value ?? ""} required={required} autoFocus={autoFocus} maxLength={maxLength} />}
  </>;
}

function Editor({ kind, item, profile, panel, onSave, onCancel }) {
  async function submit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const user = actor(panel);
    if (kind === "instruction") return onSave(item?.id ? "put" : "post", item?.id ? `/staff/instructions/${item.id}` : `/staff/patients/${profile.id}/instructions`,
      { instruction_text: f.text, ...(item?.id ? {} : { stage: profile.stage }), user });
    if (kind === "question") return onSave(item?.id ? "put" : "post", item?.id ? `/staff/questions/${item.id}` : `/staff/patients/${profile.id}/questions`,
      { question: f.question, answer: f.answer, ...(item?.id ? {} : { stage: profile.stage }), user });
    if (kind === "patient") {
      const age = f.age === "" ? null : Number(f.age);
      const dob = f.date_of_birth || null;
      if (age == null && !dob) { alert("Enter an age or a date of birth."); return; }
      return onSave("patch", `/staff/patients/${profile.id}`, {
        full_name: f.full_name, phone_number: f.phone_number, age, date_of_birth: dob,
        preferred_language: f.preferred_language || null, notes: f.notes || null, location: f.location.trim() || null,
        reminder_consent: !!f.reminder_consent, updated_by: user,
      });
    }
    if (kind === "plan") return onSave("put", `/staff/patients/${profile.id}/surgery-plan`, {
      procedure_name: f.procedure_name, planned_date: f.planned_date || null, actual_date: f.actual_date || null,
      surgeon: f.surgeon || null, hospital: f.hospital || null, status: profile.stage === "post_op" ? "completed" : f.status,
      notes: f.notes || null, updated_by: user,
    });
    if (kind === "complete") return onSave("post", `/staff/patients/${profile.id}/surgery-completed`, { actual_date: f.actual_date, updated_by: user }, "post_op");
  }
  const plan = profile.surgery_plan || {};
  const stageLabel = ({ opd: "OPD", pre_op: "PRE-OP", post_op: "POST-OP" })[profile.stage] || profile.stage;
  const title = kind === "instruction" ? (item?.id ? "Edit instruction" : `Add ${stageLabel} instruction`)
    : kind === "question" ? (item?.id ? "Edit question & answer" : `Add ${stageLabel} Q&A`)
      : kind === "patient" ? "Edit patient details"
        : kind === "plan" ? (plan.id ? profile.stage === "post_op" ? "Edit surgery summary" : "Edit surgery plan" : "Add surgery plan")
          : `Mark ${profile.full_name}'s surgery completed`;
  const draftMessage = item?.status === "approved"
    ? "This item is live. Saving creates a new draft version; the current one stays live until the doctor approves the new one."
    : kind === "instruction" ? "Saved as Draft. The voice agent uses it only after the doctor approves it."
      : "Saved as Draft. Only write answers the doctor has approved.";
  return <div className="overlay show"><form className="modal-card" onSubmit={submit}>
    <h2>{title}</h2>
    {(kind === "instruction" || kind === "question") && <p className="modal-sub">{draftMessage}</p>}
    {kind === "patient" && <p className="modal-sub">A changed name or phone also updates this patient's pending reminders. Date of birth is optional: when added or changed, it is authoritative and the age is recalculated from it. Otherwise update the age directly.</p>}
    {kind === "plan" && <p className="modal-sub">Written by the doctor. The voice agent reads it only after the caller is verified. A patient can move to post-op only when the plan has a date.</p>}
    {kind === "instruction" && <Field name="text" title="Instruction (the agent says this to the patient)" value={item?.instruction_text} area required autoFocus maxLength={4000} />}
    {kind === "question" && <><Field name="question" title="Question the patient may ask" value={item?.question} required autoFocus maxLength={2000} /><Field name="answer" title="Approved answer" value={item?.answer} area required maxLength={4000} /></>}
    {kind === "patient" && <>
      <Field name="full_name" title="Full name" value={profile.full_name} required />
      <div className="row2"><div><Field name="phone_number" title="Phone" value={profile.phone_number} required /></div><div><Field name="age" title="Age (years)" type="number" value={profile.age} /></div></div>
      <label htmlFor="edit-date_of_birth">Date of birth (optional — overrides age and recalculates it)</label>
      <input id="edit-date_of_birth" className="field" name="date_of_birth" type="date" defaultValue={profile.date_of_birth || ""} />
      <Field name="location" title="Location / area" value={profile.location} maxLength={200} />
      <label>Preferred language <select className="field" name="preferred_language" defaultValue={profile.preferred_language || ""}><option value="">Default</option><option value="en">English</option><option value="hi">Hindi</option><option value="or">Odia</option></select></label>
      <Field name="notes" title="Notes (staff only)" value={profile.notes} area />
      <label className="check"><input type="checkbox" name="reminder_consent" defaultChecked={profile.reminder_consent && !profile.call_opted_out} /> Patient consented to reminder calls</label>
    </>}
    {kind === "plan" && <>
      <Field name="procedure_name" title="Procedure" value={plan.procedure_name} required />
      <div className="row2"><div><Field name="planned_date" title="Planned date" type="date" value={plan.planned_date} /></div><div><Field name="actual_date" title="Actual surgery date (after surgery)" type="date" value={plan.actual_date} /></div></div>
      <div className="row2"><div><Field name="surgeon" title="Surgeon" value={plan.surgeon} /></div><div><Field name="hospital" title="Hospital" value={plan.hospital} /></div></div>
      {profile.stage !== "post_op" && <label>Status <select className="field" name="status" defaultValue={plan.status || "planned"}>{["planned", "postponed", "completed", "cancelled"].map(s => <option key={s} value={s}>{label(s)}</option>)}</select></label>}
      <Field name="notes" title="Notes" value={plan.notes} area />
    </>}
    {kind === "complete" && <><p className="modal-sub">This records the day the surgery happened and moves the patient to POST-OP in one step. This cannot be undone.</p><Field name="actual_date" title="Actual surgery date" type="date" value={plan.actual_date || plan.planned_date || new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10)} required /></>}
    <div className="modal-actions"><button className="btn ghost" type="button" onClick={onCancel}>Cancel</button><button className="btn brand" type="submit">{kind === "instruction" || kind === "question" ? "Save as draft" : kind === "patient" ? "Save details" : kind === "plan" ? "Save plan" : "Complete surgery & move to Post-Op"}</button></div>
  </form></div>;
}

function ReminderEditor({ stage, patients, reminder, initialPatientId, profile, inline = false, panel, onSave, onCancel }) {
  const [patientId, setPatientId] = useState(String(reminder?.patient_id || initialPatientId || ""));
  const patient = patients.find(p => String(p.id) === patientId);
  const [language, setLanguage] = useState(reminder?.language || patient?.preferred_language || "");
  const [saving, setSaving] = useState(false);
  const inputTime = value => value ? new Date(new Date(value).getTime() + 330 * 60000).toISOString().slice(0, 16) : "";
  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    if (!confirm("Save this reminder? Eligible reminders may place real calls.")) return;
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const age = patient ? (patient.age ?? reminder?.age ?? null) : (f.age ? Number(f.age) : null);
    const dob = patient ? (patient.date_of_birth || null) : (f.date_of_birth || null);
    if (!patient && !age && !dob) { alert("Enter an age or a date of birth."); return; }
    const body = {
      name: patient?.full_name || f.name, phone: patient?.phone_number || f.phone,
      date_of_birth: dob,
      appointment_at: f.appointment_at + ":00+05:30", scheduled_call_at: f.scheduled_call_at + ":00+05:30",
      reminder_message: f.reminder_message, language: language || null, consent: true,
      patient_id: patientId ? Number(patientId) : null, updated_by: actor(panel),
      age: stage === "opd" ? age : (reminder?.age ?? patient?.age ?? null),
      injury_details: stage === "opd" ? (f.injury_details || null) : (reminder?.injury_details || null),
      ...(reminder ? {} : { stage }),
    };
    setSaving(true);
    try { await onSave(reminder ? "put" : "post", reminder ? `/appointments/${reminder.id}` : "/appointments", body); }
    finally { setSaving(false); }
  }
  const stageLabel = stage === "pre_op" ? "PRE-OP" : stage === "post_op" ? "POST-OP" : "OPD";
  const appointmentDefault = reminder ? inputTime(reminder.appointment_at) : stage === "pre_op" && profile?.surgery_plan?.planned_date ? profile.surgery_plan.planned_date + "T08:00" : "";
  const messageDefault = reminder?.reminder_message || (stage === "pre_op" ? "Follow the preparation checklist provided by the clinic" : stage === "post_op" ? "Recovery check-in after your surgery" : "");
  const form = <form className={inline ? "ob-form" : "modal-card"} onSubmit={submit}>
    {!inline && <><h2>{reminder ? "Edit" : "Schedule"} {stageLabel} reminder</h2><p className="modal-sub">{stage === "pre_op" ? "The patient must be in pre-op with a surgery plan. The agent asks if they received the preparation instructions and if they have questions." : stage === "post_op" ? "The patient must be in post-op with a completed surgery. The agent checks how they feel, gives the next follow-up, and saves any concern for the clinic." : "Pick a confirmed patient, set the appointment, the doctor's approved message and the call time."}</p></>}
    <label htmlFor="reminder-patient">Confirmed patient</label>
    <select id="reminder-patient" className="field" value={patientId} onChange={e => { const id = e.target.value; setPatientId(id); const p = patients.find(x => String(x.id) === id); if (p?.preferred_language) setLanguage(p.preferred_language); }} required={stage !== "opd"} disabled={!!reminder?.patient_id}>
      <option value="">{inline ? "New patient (enter details below)" : "Select a patient…"}</option>{patients.filter(p => stage === "opd" || p.stage === stage || String(p.id) === patientId).map(p => <option key={p.id} value={p.id} disabled={p.call_opted_out || !p.reminder_consent}>{p.full_name} · {fmtPhone(p.phone_number)}{p.call_opted_out || !p.reminder_consent ? " (no reminder consent)" : ""}</option>)}
    </select>
    {inline && <p className="ob-sub">Choose an existing patient, or enter a new one below: the patient record is created automatically and the reminder is called at its call time.</p>}
    {inline && <><label htmlFor="reminder-name">Name</label><input id="reminder-name" className="field" name="name" key={"name-" + patientId} defaultValue={patient?.full_name || reminder?.name || ""} readOnly={!!patient} required /><label htmlFor="reminder-phone">Phone</label><input id="reminder-phone" className="field" name="phone" key={"phone-" + patientId} defaultValue={patient?.phone_number || reminder?.phone || ""} readOnly={!!patient} placeholder="+91..." required /><label htmlFor="reminder-age">Age {patient ? "" : "(required if no date of birth)"}</label><input id="reminder-age" className="field" name="age" type="number" min="0" max="120" key={"age-" + patientId} defaultValue={patient?.age ?? reminder?.age ?? ""} readOnly={!!patient} /><label htmlFor="reminder-dob">Date of birth (optional)</label><input id="reminder-dob" className="field" name="date_of_birth" type="date" key={"dob-" + patientId} defaultValue={patient?.date_of_birth || ""} readOnly={!!patient} /></>}
    {!inline && stage === "opd" && !patient && <><Field name="name" title="Name" value={reminder?.name} required /><Field name="phone" title="Phone" value={reminder?.phone} required /><div className="row2"><div><Field name="age" title="Age (required if no date of birth)" type="number" value={reminder?.age} /></div><div><Field name="date_of_birth" title="Date of birth (optional)" type="date" value={reminder?.date_of_birth} /></div></div></>}
    <div className={inline ? undefined : "row2"}><div><Field name="appointment_at" title={stage === "pre_op" ? "Surgery date and time (IST)" : stage === "post_op" ? "Follow-up appointment date and time (IST)" : "Appointment date and time (IST)"} type="datetime-local" value={appointmentDefault} required /></div>
      <div><Field name="scheduled_call_at" title="Call date and time (IST)" type="datetime-local" value={inputTime(reminder?.scheduled_call_at)} required /></div></div>
    {stage === "opd" && <>{patient && <p className="ob-sub">Age for verification: {ageLabel(patient)}. Change it on the patient record.</p>}<Field name="injury_details" title="Injury details (optional)" value={reminder?.injury_details} /></>}
    <Field name="reminder_message" title={inline ? "Doctor's reminder" : "Doctor's approved message"} value={messageDefault} area required maxLength={4000} />
    <label htmlFor="reminder-lang">Language</label><select id="reminder-lang" className="field" value={language} onChange={e => setLanguage(e.target.value)}><option value="">Default</option><option value="en">English</option><option value="hi">Hindi</option><option value="or">Odia</option></select>
    <label className="check"><input type="checkbox" required /> Patient consented to reminder calls</label>
    <div className={inline ? "ob-actions" : "modal-actions"}>{inline ? <><button className="btn brand" disabled={saving}>{saving ? "Saving…" : reminder ? "Save changes" : "Save reminder"}</button><button type="button" className="btn ghost" onClick={onCancel} disabled={saving}>Cancel</button></> : <><button type="button" className="btn ghost" onClick={onCancel} disabled={saving}>Cancel</button><button className="btn brand" disabled={saving}>{saving ? "Saving…" : reminder ? "Save changes" : "Save reminder"}</button></>}</div>
  </form>;
  return inline ? form : <div className="overlay show">{form}</div>;
}

export default function StagesView({ route }) {
  const dash = useDash();
  const { api, data, load, toast, panel, callNow, callingId, goView, search } = dash;
  const [stage, section] = route.split(":");
  const [patients, setPatients] = useState([]);
  const [selected, setSelected] = useState(null);
  const [profile, setProfile] = useState(null);
  const [editor, setEditor] = useState(null);
  const [extra, setExtra] = useState(null);
  const [reminderEditor, setReminderEditor] = useState(null);
  const [file, setFile] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const [callbackFilter, setCallbackFilter] = useState("pending");
  const [attempts, setAttempts] = useState({});
  const doctor = panel === "doctor";

  const refreshPatients = useCallback(async () => {
    try { setPatients(await api.get("/staff/patients?limit=500")); }
    catch (err) { if (err.status !== 401) toast(err.message, true); }
  }, [api, toast]);
  const refreshProfile = useCallback(async (id) => {
    try { setProfile(await api.get(`/staff/patients/${id}`)); }
    catch (err) { if (err.status !== 401) toast(err.message, true); }
  }, [api, toast]);
  useEffect(() => { refreshPatients(); }, [refreshPatients]);
  useEffect(() => { setPatients(data.patients || []); }, [data.patients]);
  useEffect(() => {
    let active = true;
    setProfile(null);
    if (selected) api.get(`/staff/patients/${selected}`).then(p => { if (active) setProfile(p); })
      .catch(err => { if (active && err.status !== 401) toast(err.message, true); });
    return () => { active = false; };
  }, [selected, api, toast]);
  const list = patients.filter(p => p.stage === stage && matchesSearch(p, ["full_name", "phone_number"], search));
  const reminderRows = (data.reminders || []).filter(r => r.stage === stage && matchesSearch(r, ["name", "phone", "status", "outcome"], search));
  useEffect(() => {
    if (!list.some(p => p.id === selected)) setSelected(list[0]?.id || null);
  }, [stage, patients, search, selected]);

  async function save(method, path, body, nextStage) {
    try {
      await api[method](path, body);
      setEditor(null);
      toast("Saved");
      await refreshPatients();
      await load();
      if (nextStage) goView(`${nextStage}:patients`);
      else if (selected) await refreshProfile(selected);
      return true;
    } catch (err) { if (err.status !== 401) toast(err.message, true); return false; }
  }
  async function move(to) {
    if (!confirm(`Move this patient to ${to === "pre_op" ? "pre-op" : "OPD"}?`)) return;
    await save("post", `/staff/patients/${profile.id}/stage`, { to_stage: to, updated_by: actor(panel) }, to);
  }
  async function changeOpdVisit(patientId, action) {
    const message = action === "complete"
      ? "Mark this OPD visit completed? This does not change appointments, reminders, or the patient profile."
      : "Start a new OPD visit for this patient?";
    if (!confirm(message)) return false;
    return save("post", `/staff/patients/${patientId}/opd-visit/${action}`, { updated_by: actor(panel) });
  }
  async function cancelOpd(patientId, patientName) {
    if (!confirm(`Cancel OPD registration for ${patientName} and return them to New Callers?`)) {
      return;
    }

    try {
      await api.post(`/staff/patients/${patientId}/cancel-opd`);

      setSelected(null);
      setProfile(null);

      await refreshPatients();
      await load();

      toast(`${patientName} returned to New Callers`);

      goView("opd:new");
    } catch (err) {
      if (err.status !== 401) {
        toast(err.message, true);
      }
    }
  }
  async function versionAction(kind, id, action) {
    if (!confirm(`${label(action)} this item?`)) return;
    await save("post", `/staff/${kind}/${id}/${action}`, action === "approve" ? { approved_by: actor(panel) } : undefined);
  }
  async function inspect(path, title) {
    try { setExtra({ title, rows: await api.get(path) }); }
    catch (err) { if (err.status !== 401) toast(err.message, true); }
  }
  async function showHistory(reminder) {
    const request = {};
    setExtra({ title: "Call history", id: reminder.id, name: reminder.name, rows: null, request });
    try {
      const rows = await api.get(`/appointments/${reminder.id}/calls`);
      setExtra(current => current?.request === request ? { ...current, rows: Array.isArray(rows) ? rows : [], request: null } : current);
    } catch (err) {
      if (err.status === 401) return;
      setExtra(current => current?.request === request ? { ...current, rows: [], error: err.message, request: null } : current);
    }
  }
  async function importReminders() {
    if (!file || !confirm("Import appointments? Eligible patients may receive real calls.")) return;
    const form = new FormData();
    form.append("file", file);
    try { setImportResult(await api.post("/appointments/import", form)); await load(); toast("Import complete"); }
    catch (err) { if (err.status !== 401) toast(err.message, true); }
  }
  const stageKey = stage === "pre_op" ? "preop" : stage === "post_op" ? "postop" : "opd";
  const patientContext = {
    ...dash,
    data: { ...data, patients },
    selected: { [stageKey]: selected },
    setSelected: (_, id) => { if (id !== selected && !dash.canLeave()) return; setEditor(null); setSelected(id); },
    profiles: profile ? { [profile.id]: profile } : {},
    ensureProfile: (id) => { if (profile?.id !== id) refreshProfile(id); },
    refreshPatientProfile: async (id) => { await refreshProfile(id); await load(); },
    callerDetails: dash.details,
    ensureCaller: dash.ensureDetail,
    attempts,
    toggleAttempts: async (id) => {
      if (attempts[id] !== undefined) {
        setAttempts(current => { const next = { ...current }; delete next[id]; return next; });
      } else {
        setAttempts(current => ({ ...current, [id]: null }));
        try { const rows = await api.get(`/appointments/${id}/attempts`); setAttempts(current => ({ ...current, [id]: rows })); }
        catch (err) { setAttempts(current => ({ ...current, [id]: { error: err.message } })); }
      }
    },
    openPatientEdit: () => setEditor({ kind: "patient" }),
    openPlan: () => setEditor({ kind: "plan" }),
    openSurgeryComplete: () => setEditor({ kind: "complete" }),
    openMove: (_, to) => move(to),
    openCancelOpd: (patientId, patientName) => cancelOpd(patientId, patientName),
    changeOpdVisit,
    openVersion: (kind, _, id) => {
      const type = kind === "q" ? "question" : "instruction";
      const items = type === "question" ? profile?.questions : profile?.instructions;
      setEditor({ kind: type, item: id ? items?.find(item => item.id === id) : null });
    },
    versionAction: (kind, action, _, id) => versionAction(kind === "q" ? "questions" : "instructions", id, action),
    openReminderAdd: (id) => setReminderEditor({ patient_id: id }),
    setCallback: (id, status) => save("post", `/staff/callbacks/${id}/status`, { status }),
    go: (s, target) => goView(`${s === "preop" ? "pre_op" : s === "postop" ? "post_op" : s}:${target === "outbound" ? "reminders" : target}`),
  };
  if (section === "patients") return <DashContext.Provider value={patientContext}>
    <PatientsStageView stageKey={stageKey} />
    {editor && profile && <Editor key={`${editor.kind}-${editor.item?.id || ""}`} {...editor} profile={profile} panel={panel} onSave={save} onCancel={() => setEditor(null)} />}
    {reminderEditor && <ReminderEditor stage={stage} patients={patients} profile={profile} initialPatientId={reminderEditor.patient_id} panel={panel} onCancel={() => setReminderEditor(null)} onSave={async (...args) => { if (await save(...args)) setReminderEditor(null); }} />}
  </DashContext.Provider>;
  if (section === "inbound") return <DashContext.Provider value={patientContext}>
    <InboundView stageKey={stageKey} />
  </DashContext.Provider>;
  const sectionCard = (title, children) => <section className="section-card" style={{ margin: "12px 0" }}><div className="section-head"><h3>{title}</h3></div>{children}</section>;
  const versions = (kind, rows) => <>
    <button className="btn ghost sm" onClick={() => setEditor({ kind })}>＋ Add {kind}</button>
    {rows?.length ? rows.map(item => <div className={(kind === "question" ? "qa-item " : "ver-item ") + item.status} key={item.id}>
      <div className={kind === "question" ? "qa-top" : "ver-top"}><span className={"badge " + item.status}>{label(item.status)}</span><span className="meta">v{item.version} · {item.status === "approved" ? "approved by " + (item.approved_by || "?") : "by " + (item.created_by || "?")}</span></div>
      {kind === "question" ? <><div className="qa-q">Q: {item.question}</div><div className="qa-a">A: {item.answer}</div></> : <div className="ver-text">{item.instruction_text}</div>}
      {["draft", "approved"].includes(item.status) && <button className="btn ghost sm" onClick={() => setEditor({ kind, item })}>Edit</button>}{" "}
      {doctor && item.status === "draft" && <button className="btn approve sm" onClick={() => versionAction(kind === "question" ? "questions" : "instructions", item.id, "approve")}>Approve</button>}{" "}
      {doctor && ["draft", "approved"].includes(item.status) && <button className="btn decline sm" onClick={() => versionAction(kind === "question" ? "questions" : "instructions", item.id, "archive")}>Archive</button>}
    </div>) : <p>No items yet.</p>}
  </>;

  return <>
    {section === "callbacks" ? <><div className="chips">{[["pending", "To call"], ["approved", "Done"], ["declined", "Dismissed"], ["all", "All"]].map(([f, title]) => <button key={f} className={"chip" + (callbackFilter === f ? " active" : "")} onClick={() => setCallbackFilter(f)}>{title} <span style={{ opacity: .6 }}>{(data.callbacks || []).filter(c => f === "all" || c.status === f).length}</span></button>)}</div>
      {(data.callbacks || []).filter(c => (callbackFilter === "all" || c.status === callbackFilter) && matchesSearch(c, ["name", "phone", "issue", "reason", "preferred_slot"], search)).map(c => <div className={"card cb-item" + (["urgent", "emergency"].includes(c.urgency) ? " urgent" : "") + (c.status !== "pending" ? " closed" : "")} key={c.id}><div>
        <div className="cb-top"><span className="t-name">{c.name || "Unknown caller"}</span><span className={"badge " + (c.status === "pending" ? "open" : c.status)}>{c.status === "pending" ? "To call" : c.status === "approved" ? "Done" : "Dismissed"}</span>
          {["urgent", "emergency"].includes(c.urgency) && <span className={"badge " + c.urgency}>{label(c.urgency)}</span>}{c.reason === "stage_question" && <span className="badge preop">Clinic question</span>}</div>
        <div className="cb-phone">{fmtPhone(c.phone)} · {fmtDateTime(c.created_at)}</div><div className="cb-issue"><CallbackIssue id={c.id} text={c.issue} /></div>{c.preferred_slot && <div className="mute"><b>{c.reason === "callback_request" ? "Preferred callback time:" : c.reason === "appointment_request" ? "Preferred appointment time:" : "Preferred time:"}</b> {c.preferred_slot}</div>}</div>
        <div className="cb-actions">{c.status === "pending" ? <><a className="btn call sm" href={"tel:" + c.phone}>📞 Call</a><button className="btn approve sm" onClick={() => save("post", `/staff/callbacks/${c.id}/status`, { status: "approved" })}>✓ Mark done</button><button className="btn ghost sm" onClick={() => save("post", `/staff/callbacks/${c.id}/status`, { status: "declined" })}>Dismiss</button></> : <button className="btn ghost sm" onClick={() => save("post", `/staff/callbacks/${c.id}/status`, { status: "pending" })}>Reopen</button>}</div></div>)}
      {!(data.callbacks || []).some(c => (callbackFilter === "all" || c.status === callbackFilter) && matchesSearch(c, ["name", "phone", "issue", "reason", "preferred_slot"], search)) && <div className="empty-state"><div className="big">🌿</div><h3>{callbackFilter === "pending" ? "Nothing to call" : "Nothing here"}</h3><p>No requests match this filter.</p></div>}
      <p className="section-note" style={{ marginTop: 14 }}>Mark a request Done after you have called the patient.</p></>
      : section === "reminders" ? <>{stage === "opd" && <><div className="stage-note"><b>Testing notice:</b> verify the server address before saving or importing; it may be production. Scheduled reminders may trigger real calls when outbound is enabled.</div><div className="ob-grid">
        <div className="card ob-card"><div className="ob-kicker">01 · Import</div><div className="ob-head"><h2>Upload an Excel sheet</h2><span className="pill">Available</span></div><p className="ob-sub">Required: <b>name, phone, age, date, time, call date, call time, reminder message</b>. Optional: date of birth, injury, language and consent. Each row needs an age or a date of birth; when a date of birth is given, the age is derived from it. Dates and times are interpreted in India time. Each row creates or reuses the patient automatically.</p>
          <div className="ob-file"><label htmlFor="stageReminderFile">Excel file (.xlsx)</label><div className="ob-file-row"><input id="stageReminderFile" type="file" accept=".xlsx" disabled={!doctor} onChange={e => setFile(e.target.files[0] || null)} /></div><p>{file ? <>Selected: <b>{file.name}</b></> : "Choose a file to import."}</p></div><div className="ob-actions full"><button className="btn brand" disabled={!file || !doctor} onClick={importReminders}>Import appointments</button></div>
          {importResult && <div className="ob-results"><b>Imported: {importResult.imported}</b>{importResult.created_patients != null && <> · New patients created: {importResult.created_patients}</>}{importResult.linked != null && <> · Linked to a patient: {importResult.linked}</>} · Skipped: {(importResult.skipped || []).length}{(importResult.skipped || []).length > 0 && <ul>{importResult.skipped.map((s, i) => <li key={i}>Row {s.row}: {s.reason}</li>)}</ul>}</div>}
        </div><div className="card ob-card"><div className="ob-kicker">02 · Manual entry</div><div className="ob-head"><h2>{reminderEditor?.id ? "Edit appointment" : "Schedule a reminder"}</h2></div><p className="ob-sub">Pick a confirmed patient, set the appointment, the doctor's approved message and the call time.</p><ul className="ob-check"><li>Patient name and phone</li><li>Doctor's approved message</li><li>Preferred call date and time</li></ul><div><button className="btn ghost" disabled={!doctor || (!!reminderEditor && !reminderEditor.id)} onClick={() => setReminderEditor({})}><Plus size={15} /> Schedule reminder</button></div>
          {reminderEditor && <ReminderEditor key={reminderEditor.id || "new"} stage={stage} patients={patients} reminder={reminderEditor.id ? reminderEditor : null} inline panel={panel} onCancel={() => setReminderEditor(null)} onSave={async (...args) => { if (await save(...args)) setReminderEditor(null); }} />}
        </div>
      </div></>}
        {stage !== "opd" && reminderEditor && <ReminderEditor key={reminderEditor.id || "new"} stage={stage} patients={patients} reminder={reminderEditor.id ? reminderEditor : null} panel={panel} onCancel={() => setReminderEditor(null)} onSave={async (...args) => { if (await save(...args)) setReminderEditor(null); }} />}
        {stage !== "opd" && <div className="stage-note">{stage === "pre_op" ? "Pre-op reminders are called only while the patient is still in pre-op and has a surgery plan." : "Recovery check-in calls are made only while the patient is in post-op with a completed surgery."}</div>}
        <div className="card ob-list"><div className="ob-list-head"><div><div className="ob-kicker">{stage === "opd" ? "03 · " : ""}Reminders</div><h2>{stage === "pre_op" ? "Preparation reminders" : stage === "post_op" ? "Recovery reminders" : "Appointments"}</h2><p>Showing {reminderRows.length} record{reminderRows.length === 1 ? "" : "s"} from the server.</p></div>{stage !== "opd" && doctor ? <button className="btn brand" onClick={() => setReminderEditor({})}><Plus size={15} /> Schedule reminder</button> : <span className="pill">{reminderRows.length} shown</span>}</div><div className="table-wrap"><table><thead><tr><th>Patient</th><th>Appointment (IST)</th><th>Call time (IST)</th><th>Status</th><th>Outcome</th><th>Attempts</th><th style={{ textAlign: "right" }}>Actions</th></tr></thead><tbody>
          {reminderRows.map(r => {
            const busy = r.status === "calling";
            const cancelled = r.status === "cancelled";
            return <tr key={r.id}><td className="cell-patient"><b>{r.name}</b><span>{fmtPhone(r.phone)}</span></td><td>{fmtDateTime(r.appointment_at)}</td><td>{fmtDateTime(r.scheduled_call_at)}</td><td><span className={"badge " + r.status}>{label(r.status)}</span></td><td>{r.outcome ? <span className={"badge " + r.outcome}>{label(r.outcome)}</span> : "–"}</td><td>{r.attempts ?? 0}</td><td><div className="actions-cell">
              <button className="btn brand sm" disabled={busy || cancelled || callingId === r.id} onClick={() => callNow(r.id)}><PhoneCall size={14} /> Call now</button>{" "}
              <button className="btn ghost sm" onClick={() => showHistory(r)}><History size={14} /> History</button>
              {doctor && ["pending", "unconfirmed", "completed"].includes(r.status) && <>{" "}<button className="btn ghost sm" onClick={() => setReminderEditor(r)}><Pencil size={14} /> Edit</button></>}
              {doctor && ["pending", "unconfirmed", "completed", "expired"].includes(r.status) && <>{" "}<button className="btn decline sm" onClick={() => { if (confirm("Cancel this reminder?")) save("delete", `/appointments/${r.id}?updated_by=${encodeURIComponent(actor(panel))}`); }}><Ban size={14} /> Cancel</button></>}
              {doctor && (r.attempts ?? 0) === 0 && !r.has_history && !busy && !cancelled && <>{" "}<button className="btn decline sm" onClick={() => { if (confirm("Permanently delete this reminder?")) save("delete", `/appointments/${r.id}?hard=true&updated_by=${encodeURIComponent(actor(panel))}`); }}><Trash2 size={14} /> Delete</button></>}
            </div></td></tr>;
          })}</tbody></table></div><div className="ob-foot">Call now places a real call immediately, even outside the usual schedule. Editing a completed or unconfirmed reminder schedules a new call and resets its status to pending. Cancel keeps call history; Delete only works for a reminder that was never called. The Doctor panel switch is not separate access control.</div></div>
      </>
        : <><div className={section === "inbound" ? "layout-3" : "layout"}>
          <div className="list-card"><div className="list-head2"><span>Patients ({list.length})</span><span>Newest</span></div>{list.map(p => <button key={p.id} className={"patient-row" + (selected === p.id ? " active" : "")} onClick={() => { setEditor(null); setSelected(p.id); }}><span className="p-ava">{(p.full_name || "?").split(/\s+/).slice(0, 2).map(s => s[0]).join("").toUpperCase()}</span><span className="p-body"><span className="p-name">{p.full_name}</span><span className="p-sub">{fmtPhone(p.phone_number)}</span></span><span className="p-chev">›</span></button>)}{!list.length && <p className="loading">No patients in this stage.</p>}</div>
          <div className="card">{!profile ? <div className="loading">Select a patient.</div> : section === "inbound" ? <Inbound patient={profile} callers={data.callers} api={api} /> : <>
            <div className="detail-head"><div className="d-ava">{initials(profile.full_name)}</div><div className="d-main"><h2>{profile.full_name} <span className={"badge " + (stage === "pre_op" ? "preop" : stage === "post_op" ? "postop" : "confirmed")}>{stage === "pre_op" ? "PRE-OP" : stage === "post_op" ? "POST-OP" : "OPD"}</span></h2><div className="d-sub">{fmtPhone(profile.phone_number)} · Age {ageLabel(profile)} · DOB {fmtDob(profile.date_of_birth)} · {({ en: "English", hi: "Hindi", or: "Odia" })[profile.preferred_language] || "language not set"}</div></div><div className="d-actions">
              <a className="btn call" href={"tel:" + profile.phone_number}><PhoneCall size={15} /> Call</a>{" "}
              {doctor && stage === "opd" && <button className="btn brand sm" onClick={() => move("pre_op")}>Move to Pre-op</button>}
              {doctor && stage === "pre_op" && <><button className="btn decline" onClick={() => move("opd")}>Cancel surgery</button>{" "}<button className="btn brand" onClick={() => setEditor({ kind: "complete" })}>✓ Mark surgery completed</button></>}</div></div><div className="detail-body">
              {editor && <Editor key={`${editor.kind}-${editor.item?.id || ""}`} {...editor} profile={profile} panel={panel} onSave={save} onCancel={() => setEditor(null)} />}
              {sectionCard("Patient record", <><button className="btn ghost sm" onClick={() => setEditor({ kind: "patient" })}>✎ Edit details</button><div className="facts">{[["Full name", profile.full_name], ["Phone", fmtPhone(profile.phone_number)], ["Age", ageLabel(profile)], ["Date of birth", fmtDob(profile.date_of_birth)], ["Location", profile.location || "Not provided"], ["Reminder consent", profile.reminder_consent && !profile.call_opted_out ? "Yes" : "No"]].map(([k, v]) => <div className="fact" key={k}><span>{k}</span><b>{v}</b></div>)}</div><PatientCategoryTags patientId={profile.id} />{profile.notes && <p className="section-note"><b>Notes:</b> {profile.notes}</p>}</>)}
              {stage !== "opd" && sectionCard("Surgery plan", <><p>{profile.surgery_plan ? `${profile.surgery_plan.procedure_name} · ${profile.surgery_plan.planned_date || "Date not set"} · ${label(profile.surgery_plan.status)}` : "No plan yet."}</p>{doctor && <button className="btn ghost sm" onClick={() => setEditor({ kind: "plan" })}>Edit plan</button>}</>)}
              {sectionCard("Instructions", versions("instruction", profile.instructions))}
              {sectionCard("Questions & answers", versions("question", profile.questions))}
              {sectionCard("Outbound reminders", <>{doctor && <button className="btn ghost sm" onClick={() => { setReminderEditor({ patient_id: profile.id }); }}><Plus size={14} /> Schedule reminder</button>}{(profile.appointments || []).filter(a => a.stage === stage).length ? <div className="table-wrap"><table><thead><tr><th>Appointment</th><th>Call time</th><th>Status</th><th>Attempts</th></tr></thead><tbody>{profile.appointments.filter(a => a.stage === stage).map(a => <tr key={a.id}><td>{fmtDateTime(a.appointment_at)}</td><td>{fmtDateTime(a.scheduled_call_at)}</td><td>{label(a.status)}</td><td>{a.attempts}</td></tr>)}</tbody></table></div> : <p>No reminders yet.</p>}</>)}
              {reminderEditor && <ReminderEditor stage={stage} patients={patients} initialPatientId={reminderEditor.patient_id} panel={panel} onCancel={() => setReminderEditor(null)} onSave={async (...args) => { if (await save(...args)) setReminderEditor(null); }} />}
              {sectionCard("Concerns", (profile.concerns || []).length ? profile.concerns.map(c => <p key={c.id}><CallbackIssue id={c.id} text={c.issue} /> · {label(c.status)}</p>) : <p>No concerns reported.</p>)}
              {sectionCard("Stage history", (profile.episodes || []).length ? profile.episodes.map((e, i) => <p key={i}>{label(e.stage)} · {label(e.status)} · {fmtDateTime(e.started_at)}</p>) : <p>No stage history.</p>)}
            </div></>}</div>
          {section === "inbound" && profile && <div className="side-panel"><div className="section-card"><div className="section-head"><h3>{stage === "pre_op" ? "Pre-Op details" : "Recovery details"}</h3></div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}><span className="p-ava">{initials(profile.full_name)}</span><div><b>{profile.full_name}</b><div className="mute">{fmtPhone(profile.phone_number)}</div></div></div>
            {[["Procedure", profile.surgery_plan?.procedure_name || "–"], [stage === "pre_op" ? "Planned date" : "Surgery date", profile.surgery_plan?.actual_date || profile.surgery_plan?.planned_date || "–"], ["Surgeon", profile.surgery_plan?.surgeon || "–"]].map(([k, v]) => <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "7px 0", borderBottom: "1px dashed #e8efef" }}><span className="mute">{k}</span><b>{v}</b></div>)}
            <button className="btn ghost sm" style={{ marginTop: 12, width: "100%" }} onClick={() => goView(`${stage}:patients`)}>Open patient profile →</button><p className="mute">Instructions and Q&amp;A are added from the patient profile.</p></div></div>}
        </div></>}
    {extra?.title === "Call history" && <OutboundHistory key={extra.id} name={extra.name} rows={extra.rows} error={extra.error} onClose={() => setExtra(null)} />}
    {extra && extra.title !== "Call history" && <div className="card" style={{ padding: 18, marginTop: 16 }}><h3>{extra.title}</h3><button className="btn ghost sm" onClick={() => setExtra(null)}>Close</button>
      {Array.isArray(extra.rows) && extra.rows.length ? extra.rows.map((r, i) => <div className="note" key={i}><p>{fmtDateTime(r.placed_at || r.started_at)} · {label(r.outcome || "")} {r.summary || ""}</p>{(r.messages || []).map((m, j) => <p key={j}>{m.role}: {m.text_en || m.text}</p>)}</div>) : <p>No records.</p>}</div>}
  </>;
}

function Inbound({ patient, callers, api }) {
  const [calls, setCalls] = useState(null);
  const [index, setIndex] = useState(0);
  const caller = (callers || []).find(c => c.patient_id === patient.id);
  useEffect(() => {
    let active = true;
    setCalls(null);
    setIndex(0);
    if (caller) api.get(`/staff/callers/${caller.id}`).then(d => { if (active) setCalls((d.calls || []).filter(c => c.direction !== "outbound")); }).catch(() => { if (active) setCalls([]); });
    return () => { active = false; };
  }, [caller?.id, api]);
  const call = calls?.[index];
  return <><div className="detail-head"><div className="d-main"><h2>Call with {patient.full_name}</h2><div className="d-sub">{fmtPhone(patient.phone_number)} · inbound{call ? " · " + fmtDateTime(call.started_at) : ""}</div></div></div><div className="detail-body">
    {!caller ? <p className="section-note">No inbound call is recorded for this patient yet.</p> : !calls ? <div className="loading">Loading the calls…</div> : !calls.length ? <p className="section-note">No inbound call is recorded for this patient yet.</p> : <>
      {calls.length > 1 && <div className="call-pick">{calls.map((c, i) => <button key={i} className={i === index ? "active" : ""} onClick={() => setIndex(i)}><span>{fmtDateTime(c.started_at)}</span><span className="mute">{(c.messages || []).length} messages</span></button>)}</div>}
      {call.summary && <div className="section-card"><div className="section-head"><h3>AI summary</h3></div><p className="section-note" style={{ whiteSpace: "pre-wrap" }}>{call.summary}</p></div>}
      <div className="bubbles" style={{ maxHeight: 480, border: "1px solid var(--line)", borderRadius: 12 }}>{(call.messages || []).map((m, i) => <div key={i} className={"bubble " + (m.role === "bot" ? "bot" : "patient")}>{m.text_en || m.text}</div>)}{!(call.messages || []).length && <p className="section-note">No lines saved for this call.</p>}</div>
    </>}
  </div></>;
}
