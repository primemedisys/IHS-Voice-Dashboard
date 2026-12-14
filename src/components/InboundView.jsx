import { useEffect } from "react";
import { PhoneCall, SearchX } from "lucide-react";
import { useDash } from "../context.js";
import { API_STAGE, STAGE_BADGE, STAGE_LABEL } from "../stages.js";
import { fmtDateTime, fmtDay, fmtPhone, initials, label, matchesSearch } from "../utils.js";
import EmptyState from "./EmptyState.jsx";

function stageAt(iso, episodes) {
  const t = new Date(iso || "").getTime();
  if (!Number.isFinite(t)) return "";
  const eps = (episodes || []).slice().sort((a, b) => new Date(a.started_at) - new Date(b.started_at));
  let last = null;
  for (const e of eps) {
    const s = new Date(e.started_at).getTime();
    if (!Number.isFinite(s) || s > t) break;
    last = e;
    const end = e.ended_at ? new Date(e.ended_at).getTime() : Infinity;
    if (t < end) return e.stage;
  }
  if (!last) return "opd";
  if (last.stage === "pre_op" && last.status === "cancelled") return "opd";
  return "";
}

function CallStageBadge({ iso, prof, current }) {
  const s = stageAt(iso, prof && prof.episodes);
  if (!s || s === current) return null;
  return <span className={"badge " + (STAGE_BADGE[s] || "")}>{STAGE_LABEL[s] || s}</span>;
}

export default function InboundView({ stageKey }) {
  const {
    data, search, selected, setSelected, profiles, ensureProfile,
    callerDetails, ensureCaller, callIndex, pickCall, go,
  } = useDash();

  const apiStage = API_STAGE[stageKey];
  const all = (data.patients || []).filter((p) => p.stage === apiStage);
  const list = all.filter((p) => matchesSearch(p, ["full_name", "phone_number"], search));
  const p = list.find((x) => x.id === selected[stageKey]) || list[0];

  const prof = p ? profiles[p.id] : null;
  const caller = p ? (data.callers || []).find((c) => c.patient_id === p.id) : null;
  const detail = caller ? callerDetails[caller.id] : null;
  const calls = detail ? (detail.calls || []).filter((c) => c.direction !== "outbound") : [];
  const ci = Math.min(callIndex[p ? p.id : null] || 0, Math.max(calls.length - 1, 0));
  const call = calls[ci];

  useEffect(() => {
    if (!p) return;
    ensureProfile(p.id);
    if (caller) ensureCaller(caller.id);
  }, [p?.id, caller?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!all.length) {
    return <EmptyState icon={<PhoneCall size={28} />} title="No patients in this stage" text="Inbound calls of patients in this stage appear here." />;
  }
  if (!p) {
    return <EmptyState icon={<SearchX size={28} />} title="No match" text="No patient matches the search." />;
  }

  const plan = prof && prof.surgery_plan;
  const openConcerns = prof ? (prof.concerns || []).filter((c) => c.status === "pending").length : 0;
  const rows = stageKey === "preop"
    ? [["Procedure", plan ? plan.procedure_name : "–"], ["Planned date", plan ? fmtDay(plan.planned_date) : "–"], ["Surgeon", plan ? plan.surgeon || "–" : "–"]]
    : [["Surgery", plan ? plan.procedure_name : "–"], ["Surgery date", plan ? fmtDay(plan.actual_date || plan.planned_date) : "–"], ["Status", plan ? label(plan.status) : "–"], ["Open concerns", String(openConcerns)]];

  return (
    <div className="layout-3">
      <div className="list-card">
        <div className="list-head2"><span>Patients ({list.length})</span><span>Newest</span></div>
        {list.map((x) => (
          <button key={x.id} className={"patient-row" + (x.id === p.id ? " active" : "")} onClick={() => setSelected(stageKey, x.id)}>
            <span className="p-ava">{initials(x.full_name)}</span>
            <span className="p-body">
              <span className="p-name">{x.full_name}</span>
              <span className="p-sub">{fmtPhone(x.phone_number)}</span>
            </span>
            <span className="p-chev">›</span>
          </button>
        ))}
        {list.length === 0 && <div className="loading">No patient matches the search.</div>}
      </div>

      <div className="card">
        <div className="detail-head">
          <div className="d-main">
            <h2>Call with {p.full_name}</h2>
            <div className="d-sub">
              {fmtPhone(p.phone_number)} · inbound{call ? " · " + fmtDateTime(call.started_at) : ""}
              {call ? <span> <CallStageBadge iso={call.started_at} prof={prof} current={apiStage} /></span> : null}
            </div>
          </div>
        </div>
        <div className="detail-body">
          {!caller
            ? <p className="section-note" style={{ margin: 0 }}>No inbound call is recorded for this patient yet.</p>
            : !detail
              ? <div className="loading">Loading the calls…</div>
              : calls.length === 0
                ? <p className="section-note" style={{ margin: 0 }}>No inbound call is recorded for this patient yet.</p>
                : (
                  <>
                    {calls.length > 1 && (
                      <div className="call-pick">
                        {calls.map((c, i) => (
                          <button key={i} className={i === ci ? "active" : ""} onClick={() => pickCall(p.id, i)}>
                            <span>{fmtDateTime(c.started_at)}</span>
                            <span className="mute" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <CallStageBadge iso={c.started_at} prof={prof} current={apiStage} />{(c.messages || []).length} messages
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    {call.summary && (
                      <div className="section-card">
                        <div className="section-head"><h3>AI summary</h3><span className="spacer" /></div>
                        <p className="section-note" style={{ margin: 0, whiteSpace: "pre-wrap" }}>{call.summary}</p>
                      </div>
                    )}
                    <div className="bubbles" style={{ maxHeight: 480, border: "1px solid var(--line)", borderRadius: 12 }}>
                      {(call.messages || []).map((m, i) => (
                        <div key={i} className={"bubble " + (m.role === "bot" ? "bot" : "patient")}>{m.text_en || m.text}</div>
                      ))}
                      {(call.messages || []).length === 0 && <p className="section-note" style={{ margin: 0 }}>No lines saved for this call.</p>}
                    </div>
                  </>
                )}
        </div>
      </div>

      <div className="side-panel">
        <div className="section-card">
          <div className="section-head"><h3>{stageKey === "preop" ? "Pre-Op details" : "Recovery details"}</h3></div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <span className="p-ava" style={{ width: 38, height: 38, borderRadius: "50%", display: "grid", placeItems: "center", background: "var(--brand-soft)", color: "var(--brand-700)", fontWeight: 800, fontSize: 12 }}>{initials(p.full_name)}</span>
            <div><div style={{ fontWeight: 800 }}>{p.full_name}</div><div className="mute">{fmtPhone(p.phone_number)}</div></div>
          </div>
          {rows.map(([k, v]) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "7px 0", borderBottom: "1px dashed #e8efef", fontSize: 12.5 }}>
              <span className="mute">{k}</span><b>{v}</b>
            </div>
          ))}
          <button className="btn ghost sm" style={{ marginTop: 12, width: "100%", justifyContent: "center" }}
                  onClick={() => { setSelected(stageKey, p.id); go(stageKey, "patients"); }}>
            Open patient profile →
          </button>
          <p className="mute" style={{ margin: "10px 0 0", lineHeight: 1.5 }}>Instructions and Q&amp;A are added from the patient profile.</p>
        </div>
      </div>
    </div>
  );
}
