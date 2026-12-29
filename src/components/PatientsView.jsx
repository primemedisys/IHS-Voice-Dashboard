import { useEffect } from "react";
import { UserCheck } from "lucide-react";
import { useDash } from "../context.js";
import { ageLabel, fmtDate, fmtPhone, initials, matchesSearch } from "../utils.js";
import EmptyState from "./EmptyState.jsx";
import { activeCallIndex, CallsList, callsOf, ConvoCard, SummaryCard } from "./Conversation.jsx";

function PatientDetail({ c }) {
  const { details, callIndex, data, toast } = useDash();
  const d = details[c.id];
  if (!d) return <div className="loading">Loading the patient…</div>;

  const calls = callsOf(d);
  const idx = activeCallIndex(callIndex, c.id, calls);
  const call = calls[idx] || { messages: [], callbacks: [] };
  const cb = (call.callbacks || [])[0] || {};
  const fallbackAge = (data.callbacks || []).find((x) => x.phone === c.phone && x.age != null)?.age;

  const meta = [
    fmtPhone(c.phone),
    c.age != null ? "Age " + ageLabel(c) : fallbackAge != null ? "Age " + fallbackAge : null,
    "patient since " + fmtDate(c.first_call_at),
    c.total_calls + " call" + (c.total_calls === 1 ? "" : "s"),
  ].filter(Boolean).join(" · ");

  return (
    <>
      <div className="patient-head">
        <div className="avatar lg">{initials(c.name)}</div>
        <div>
          <h2>{c.name || "Unknown"} <span className="badge confirmed">Confirmed</span></h2>
          <p className="meta">{meta}</p>
        </div>
        <div className="head-actions">
          <a className="btn call sm" href={"tel:" + c.phone}>📞 Call</a>
          <button className="btn ghost sm" onClick={() => toast("Editing patient details comes in the next phase.")}>✎ Edit details</button>
        </div>
      </div>

      <div className="facts">
        <div className="fact"><span>Condition</span><b>{cb.issue || "–"}</b></div>
        <div className="fact"><span>Preferred slot</span><b>{cb.preferred_slot || "–"}</b></div>
        <div className="fact"><span>Total calls</span><b>{c.total_calls}</b></div>
      </div>

      <div className="patient-body">
        <SummaryCard call={call} />
        {calls.length > 1 && <CallsList id={c.id} calls={calls} activeIdx={idx} />}
        <ConvoCard call={call} />
      </div>
    </>
  );
}

export default function PatientsView() {
  const { data, search, patientId, setPatientId, ensureDetail } = useDash();
  const approved = (data.callers || []).filter((c) => c.status === "approved");
  const list = approved.filter((c) => matchesSearch(c, ["name", "phone"], search));
  const selected = approved.find((c) => c.id === patientId) || approved[0];

  // keep the selection valid, and fetch the detail the first time it is shown
  useEffect(() => {
    if (!selected) return;
    if (selected.id !== patientId) setPatientId(selected.id);
    ensureDetail(selected.id);
  }, [selected?.id, patientId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!approved.length) {
    return <EmptyState icon={<UserCheck size={28} />} title="No confirmed patients yet" text="Approve a person from the People page and they will appear here." />;
  }

  return (
    <div className="patients-grid">
      <div className="list-card">
        <div className="list-head2"><span>Patient</span><span>Since</span></div>
        {list.length ? list.map((c) => (
          <button key={c.id} className={"patient-row" + (c.id === selected.id ? " active" : "")} onClick={() => setPatientId(c.id)}>
            <div>
              <div className="pr-name">{c.name || "Unknown"}</div>
              <div className="pr-phone">{fmtPhone(c.phone)}</div>
            </div>
            <div className="pr-since">{fmtDate(c.first_call_at)}</div>
          </button>
        )) : <div className="loading">No patient matches the search.</div>}
      </div>
      <div className="card"><PatientDetail c={selected} /></div>
    </div>
  );
}
