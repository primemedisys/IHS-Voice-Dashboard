import { useEffect, useState } from "react";
import { Stethoscope, UserCheck } from "lucide-react";
import { useDash } from "../context.js";
import { API_STAGE, LANGS, STAGE_BADGE, STAGE_LABEL } from "../stages.js";
import { ageLabel, fmtDateTime, fmtDay, fmtDob, fmtPhone, initials, label, matchesSearch } from "../utils.js";
import EmptyState from "./EmptyState.jsx";
import PatientBookings from "./PatientBookings.jsx";
import PatientCategoryTags from "./PatientCategoryTags.jsx";
import InboundCallHistory from "./InboundCallHistory.jsx";
import CallbackIssue from "./CallbackIssue.jsx";
import "./patient-stage-list.css";

function Badge({ text, cls }) {
  return <span className={"badge " + (cls || "")}>{text}</span>;
}

function Facts({ rows }) {
  return (
    <div className="facts">
      {rows.map(([k, v]) => (
        <div className="fact" key={k}><span>{k}</span><b>{v ?? "–"}</b></div>
      ))}
    </div>
  );
}

function ReminderTable({ rows }) {
  if (!rows.length) return <p className="section-note" style={{ margin: 0 }}>No reminders yet.</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr><th>Appointment / surgery</th><th>Reminder call</th><th>Status</th><th>Outcome</th><th>Attempts</th></tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id}>
              <td>{fmtDateTime(a.appointment_at)}</td>
              <td>{a.scheduled_call_at ? fmtDateTime(a.scheduled_call_at) : "–"}</td>
              <td><Badge text={label(a.status)} cls={a.status} /></td>
              <td>{a.outcome ? <Badge text={label(a.outcome)} cls={a.outcome} /> : "–"}</td>
              <td>{a.attempts}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InboundCallLogs({ callerId }) {
  const { callerDetails, ensureCaller } = useDash();
  const d = callerDetails[callerId];

  useEffect(() => { if (callerId) ensureCaller(callerId); }, [callerId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!callerId) return <p className="section-note" style={{ margin: 0 }}>No caller record for this patient yet.</p>;
  if (!d) return <div className="loading">Loading conversations…</div>;

  const calls = (d.calls || []).filter((c) => c.direction !== "outbound");

  return (
    <>
      <div className="section-head" style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <h3>Inbound call logs</h3><span className="spacer" />
      </div>
      <InboundCallHistory key={callerId} calls={calls} callerId={callerId} />
    </>
  );
}

function VersionItem({ it, pid, kind }) {
  const { panel, openVersion, versionAction } = useDash();
  const doctor = panel === "doctor";
  const approved = it.status === "approved";
  const isQ = it.question !== undefined;
  const who = approved
    ? " · approved by " + (it.approved_by || "?") + (it.approved_at ? " · " + fmtDateTime(it.approved_at) : "")
    : " · by " + (it.created_by || "?");

  return (
    <div className={(isQ ? "qa-item " : "ver-item ") + it.status}>
      <div className={isQ ? "qa-top" : "ver-top"}>
        <Badge text={label(it.status)} cls={it.status} />
        <span className="meta">
          v{it.version}{who}
          {it.status === "draft" && it.supersedes_id ? " · replaces the live version once approved" : ""}
        </span>
      </div>
      {isQ
        ? <><div className="qa-q">Q: {it.question}</div><div className="qa-a">A: {it.answer}</div></>
        : <div className="ver-text">{it.instruction_text}</div>}
      {(it.status === "draft" || approved) && (
        <div className="ver-actions">
          <button className="btn ghost sm" onClick={() => openVersion(kind, pid, it.id)}>
            {approved ? "Edit (new draft)" : "Edit"}
          </button>
          {it.status === "draft" && doctor && (
            <button className="btn approve sm" onClick={() => versionAction(kind, "approve", pid, it.id)}>✓ Approve</button>
          )}
          {doctor && (
            <button className="btn decline sm" onClick={() => versionAction(kind, "archive", pid, it.id)}>Archive</button>
          )}
        </div>
      )}
    </div>
  );
}

function PlanCard({ prof, sk }) {
  const { panel, openPlan } = useDash();
  const plan = prof.surgery_plan;
  const edit = panel === "doctor"
    ? <button className="btn ghost sm" onClick={() => openPlan(prof.id, plan, sk)}>{plan ? (sk === "postop" ? "✎ Edit summary" : "✎ Edit plan") : "＋ Add surgery plan"}</button>
    : null;

  if (!plan) {
    return (
      <div className="section-card">
        <div className="section-head"><h3>Surgery plan</h3><span className="spacer" />{edit}</div>
        <p className="section-note" style={{ margin: 0 }}>
          No surgery plan yet. The doctor adds the procedure and date; a patient can move to post-op only with a dated plan.
        </p>
      </div>
    );
  }
  const rows = sk === "postop"
    ? [["Surgery", plan.procedure_name], ["Surgery date", fmtDay(plan.actual_date || plan.planned_date)], ["Surgeon", plan.surgeon], ["Status", label(plan.status)]]
    : [["Procedure", plan.procedure_name], ["Planned date", fmtDay(plan.planned_date)], ["Surgeon", plan.surgeon], ["Status", label(plan.status)]];
  return (
    <div className="section-card">
      <div className="section-head"><h3>{sk === "postop" ? "Surgery summary" : "Surgery plan"}</h3><span className="spacer" />{edit}</div>
      <Facts rows={rows} />
      {(plan.hospital || plan.notes) && (
        <p className="section-note" style={{ margin: "12px 0 0" }}>
          {plan.hospital ? <span><b>Hospital:</b> {plan.hospital} </span> : null}
          {plan.notes ? <span><b>Notes:</b> {plan.notes}</span> : null}
        </p>
      )}
    </div>
  );
}

export function ConcernsCard({ prof, sk }) {
  const { setCallback, go } = useDash();
  const rows = prof.concerns || [];
  const statusCls = (s) => (s === "pending" ? "open" : s === "approved" ? "approved" : s);
  const statusText = (s) => (s === "approved" ? "Done" : s === "declined" ? "Dismissed" : label(s));

  return (
    <div className="section-card">
      <div className="section-head">
        <h3>{sk === "postop" ? "Recovery concerns" : "Patient concerns"}</h3><span className="spacer" />
        <button className="btn ghost sm" onClick={() => go("clinic", "callbacks")}>Open Callbacks</button>
      </div>
      {rows.length ? (
        <div className="table-wrap">
          <table className="mini-table">
            <thead><tr><th>When</th><th>What the patient reported</th><th>Urgency</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td>{fmtDateTime(c.created_at)}</td>
                  <td><CallbackIssue id={c.id} text={c.issue} />{c.reason === "stage_question" ? <span>{" "}<Badge text="Clinic question" cls="preop" /></span> : null}</td>
                  <td><Badge text={label(c.urgency)} cls={c.urgency} /></td>
                  <td><Badge text={statusText(c.status)} cls={statusCls(c.status)} /></td>
                  <td style={{ textAlign: "right" }}>
                    {c.status === "pending" && <button className="btn approve sm" onClick={() => setCallback(c.id, "approved")}>✓ Mark done</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="section-note" style={{ margin: 0 }}>No concerns reported yet. Anything the patient tells the voice agent appears here.</p>
      )}
    </div>
  );
}

function PatientDetail({ sk, prof, onVisitChanged }) {
  // const { panel, data, openPatientEdit, openVersion, openReminderAdd, openSurgeryComplete, openMove } = useDash();
  
  const {
  panel,
  data,
  openPatientEdit,
  openVersion,
  openReminderAdd,
  openSurgeryComplete,
  openMove,
  openCancelOpd,
  changeOpdVisit,
  } = useDash();
  
  const apiStage = API_STAGE[sk];
  const doctor = panel === "doctor";
  const caller = (data.callers || []).find((c) => c.patient_id === prof.id);

  // const moves = [];
  // if (doctor && sk === "opd") moves.push(<button key="pre" className="btn brand" onClick={() => openMove(prof.id, "pre_op", prof.full_name)}>→ Move to Pre-Op</button>);
  
  const moves = [];

  if (doctor && sk === "opd") {

    moves.push(
      <button
        key="cancel-opd"
        className="btn decline"
        onClick={() => openCancelOpd(prof.id, prof.full_name)}
      >
        Cancel OPD
      </button>
    );
    
    moves.push(
      <button
        key="pre"
        className="btn brand"
        onClick={() => openMove(prof.id, "pre_op", prof.full_name)}
      >
        → Move to Pre-Op
      </button>
    );

  }
  if (sk === "opd") {
    const completed = prof.opd_visit_status === "completed";
    moves.unshift(<button key="visit" className="btn ghost" onClick={async () => {
      if (await changeOpdVisit(prof.id, completed ? "start" : "complete")) {
        onVisitChanged(completed ? "active" : "completed");
      }
    }}>{completed ? "＋ Start new visit" : "✓ Complete visit"}</button>);
  }
    
  if (doctor && sk === "preop") {
    moves.push(<button key="cancel" className="btn decline" onClick={() => openMove(prof.id, "opd", prof.full_name)}>Cancel surgery</button>);
    moves.push(<button key="done" className="btn brand" onClick={() => openSurgeryComplete(prof.id, prof.full_name, prof.surgery_plan)}>✓ Mark surgery completed</button>);
  }

  const instructionsTitle = sk === "opd" ? "Doctor instructions" : sk === "preop" ? "Pre-Op instructions" : "Recovery instructions";
  const reminders = (prof.appointments || []).filter((a) => a.stage === apiStage);

  return (
    <div className="card">
      <div className="detail-head">
        <div className="d-ava">{initials(prof.full_name)}</div>
        <div className="d-main">
          <h2>{prof.full_name} <Badge text={STAGE_LABEL[apiStage]} cls={STAGE_BADGE[apiStage]} /></h2>
          <div className="d-sub">
            {fmtPhone(prof.phone_number)} · Age {ageLabel(prof)} · DOB {fmtDob(prof.date_of_birth)} · {LANGS[prof.preferred_language] || "language not set"}
            {caller ? " · " + caller.total_calls + " calls" : ""}
          </div>
        </div>
        <div className="d-actions">
          <a className="btn call" href={"tel:" + prof.phone_number}>📞 Call</a>
          {moves}
        </div>
      </div>

      <div className="detail-body">
        <div className="section-card">
          <div className="section-head">
            <h3>Patient record</h3><span className="spacer" />
            <button className="btn ghost sm" onClick={() => openPatientEdit(prof)}>✎ Edit details</button>
          </div>
          <Facts rows={[
            ["Full name", prof.full_name],
            ["Phone", fmtPhone(prof.phone_number)],
            ["Age", ageLabel(prof)],
            ["Date of birth", fmtDob(prof.date_of_birth)],
            ["Location", prof.location || "Not provided"],
            ["Reminder consent", prof.reminder_consent && !prof.call_opted_out ? "Yes" : "No"],
          ]} />
          <PatientCategoryTags patientId={prof.id} />
          {sk === "opd" && <div className="section-note" style={{ marginTop: 12 }}>
            <b>OPD visit:</b> {prof.opd_visit_status === "completed" ? "Completed" : prof.opd_visit_status === "active" ? "Active" : "Not tracked yet"}
            {(prof.opd_visits || []).length > 0 && <details className="opd-visit-history">
              <summary>Visit history</summary>
              {prof.opd_visits.map(visit => <div key={visit.id}>
                {label(visit.status)} · Tracking started: {visit.started_at ? fmtDateTime(visit.started_at) : "Unknown"}
                {visit.completed_at ? ` · Completed: ${fmtDateTime(visit.completed_at)}` : ""}
              </div>)}
            </details>}
          </div>}
          {prof.notes && <p className="section-note" style={{ margin: "12px 0 0" }}><b>Notes:</b> {prof.notes}</p>}
        </div>

        {sk !== "opd" && <PlanCard prof={prof} sk={sk} />}
        {(sk === "postop" || (prof.concerns || []).length > 0) && <ConcernsCard prof={prof} sk={sk} />}
        <PatientBookings key={prof.id} patient={prof} stage={apiStage} />

        <div className="section-card">
          <div className="section-head">
            <h3>{instructionsTitle}</h3><span className="spacer" />
            <button className="btn ghost sm" onClick={() => openVersion("inst", prof.id, null)}>＋ Add instruction</button>
          </div>
          <p className="section-note">
            The voice agent uses only <b>Approved</b> items, only for this patient and only at this stage.
            {doctor ? "" : " Switch to the Doctor panel to approve."}
          </p>
          <div className="ver-list">
            {(prof.instructions || []).map((i) => <VersionItem key={i.id} it={i} pid={prof.id} kind="inst" />)}
            {(prof.instructions || []).length === 0 && <p className="section-note" style={{ margin: 0 }}>No instructions yet.</p>}
          </div>
        </div>

        <div className="section-card">
          <div className="section-head">
            <h3>Approved questions &amp; answers</h3><span className="spacer" />
            <button className="btn ghost sm" onClick={() => openVersion("q", prof.id, null)}>＋ Add Q&amp;A</button>
          </div>
          <div className="ver-list">
            {(prof.questions || []).map((q) => <VersionItem key={q.id} it={q} pid={prof.id} kind="q" />)}
            {(prof.questions || []).length === 0 && <p className="section-note" style={{ margin: 0 }}>No Q&A yet.</p>}
          </div>
        </div>

        <div className="section-card">
          <div className="section-head">
            <h3>Outbound reminders</h3><span className="spacer" />
            {doctor && (
              <button className="btn ghost sm" onClick={() => openReminderAdd(prof.id, apiStage)}>
                ＋ Schedule {sk === "postop" ? "follow-up call" : "reminder"}
              </button>
            )}
          </div>
          {!doctor && <p className="section-note" style={{ margin: "0 0 10px" }}>The doctor schedules reminders (Doctor panel).</p>}
          {doctor && sk === "postop" && (
            <p className="section-note" style={{ margin: "0 0 10px" }}>
              Recovery check-in calls are linked to the completed surgery. The patient's report and any concern are saved on the call and on the Callbacks page.
            </p>
          )}
          <ReminderTable rows={reminders} />
        </div>

        <div className="section-card">
          <p className="section-note" style={{ margin: "0 0 10px" }}>
            Every inbound call from this patient, with the full conversation.
          </p>
          <InboundCallLogs callerId={caller ? caller.id : null} />
        </div>

        {sk !== "opd" && (prof.episodes || []).length > 0 && (
          <div className="section-card">
            <div className="section-head"><h3>Stage history</h3><span className="spacer" /></div>
            <div className="table-wrap">
              <table className="mini-table">
                <thead><tr><th>Stage</th><th>Status</th><th>Started</th><th>Ended</th></tr></thead>
                <tbody>
                  {prof.episodes.map((e) => (
                    <tr key={e.id}>
                      <td><Badge text={STAGE_LABEL[e.stage] || e.stage} cls={STAGE_BADGE[e.stage] || "open"} /></td>
                      <td><Badge text={label(e.status)} cls={e.status} /></td>
                      <td>{fmtDateTime(e.started_at)}</td>
                      <td>{e.ended_at ? fmtDateTime(e.ended_at) : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PatientsStageView({ stageKey }) {
  const { data, search, selected, setSelected, profiles, ensureProfile } = useDash();
  const [visitFilter, setVisitFilter] = useState("active");
  const apiStage = API_STAGE[stageKey];
  const all = (data.patients || []).filter((p) => p.stage === apiStage);
  const list = all.filter((p) => matchesSearch(p, ["full_name", "phone_number"], search)
    && (stageKey !== "opd" || (visitFilter === "completed"
      ? p.opd_visit_status === "completed" : p.opd_visit_status !== "completed")));
  const p = list.find((x) => x.id === selected[stageKey]) || list[0];

  useEffect(() => { if (p) ensureProfile(p.id); }, [p?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (p && p.id !== selected[stageKey]) setSelected(stageKey, p.id);
  }, [p?.id, stageKey, selected, setSelected]);

  if (!all.length) {
    const text = stageKey === "opd"
      ? "Approve a caller on the New callers page and they appear here."
      : stageKey === "preop"
        ? "Open an OPD patient and choose “Move to Pre-Op” to see them here."
        : "Mark a pre-op patient's surgery completed to see them here.";
    return <EmptyState icon={stageKey === "opd" ? <UserCheck size={28} /> : <Stethoscope size={28} />} title="No patients yet" text={text} />;
  }

  const prof = p ? profiles[p.id] : null;
  const detail = !p
    ? <div className="card"><div className="loading">No patient matches the search.</div></div>
    : prof
      ? <PatientDetail sk={stageKey} prof={prof} onVisitChanged={setVisitFilter} />
      : <div className="card"><div className="loading">Loading the patient…</div></div>;

  return (
    <div className="layout patient-stage-layout">
      <div className="list-card patient-stage-list">
        {stageKey === "opd" && <div className="opd-visit-filters" role="group" aria-label="OPD visit status">
          <button type="button" className={visitFilter === "active" ? "active" : ""} aria-pressed={visitFilter === "active"} onClick={() => setVisitFilter("active")}>Active ({all.filter(x => x.opd_visit_status !== "completed").length})</button>
          <button type="button" className={visitFilter === "completed" ? "active" : ""} aria-pressed={visitFilter === "completed"} onClick={() => setVisitFilter("completed")}>Completed ({all.filter(x => x.opd_visit_status === "completed").length})</button>
        </div>}
        <div className="list-head2"><span>Patients ({list.length})</span><span>Newest</span></div>
        <div className="patient-stage-list-scroll" role="region" aria-label="Patients" tabIndex={0}>
        {list.map((x) => (
          <button key={x.id} className={"patient-row" + (x.id === (p && p.id) ? " active" : "")} aria-current={x.id === p?.id ? "true" : undefined} onClick={() => setSelected(stageKey, x.id)}>
            <span className="p-ava">{initials(x.full_name)}</span>
            <span className="p-body">
              <span className="p-name">{x.full_name}</span>
              <span className="p-sub">{fmtPhone(x.phone_number)}</span>
            </span>
            {(x.call_opted_out || !x.reminder_consent) && <Badge text="No reminder consent" cls="failed" />}
            <span className="p-chev">›</span>
          </button>
        ))}
        {list.length === 0 && <div className="loading">{stageKey === "opd" && !search ? `No ${visitFilter} OPD visits.` : "No patient matches the search."}</div>}
        </div>
      </div>
      {detail}
    </div>
  );
}
