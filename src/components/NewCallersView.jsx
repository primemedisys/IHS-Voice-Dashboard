import { useEffect } from "react";
import { CheckCircle2 } from "lucide-react";
import { useDash } from "../context.js";
import { fmtDate, fmtPhone, initials, label, matchesSearch } from "../utils.js";
import EmptyState from "./EmptyState.jsx";

function CallerDetail({ c }) {
  const { callerDetails, callerLang, setCallerLang, openApprove, decide, deciding } = useDash();
  const d = callerDetails[c.id];
  const call = d && d.calls ? d.calls[0] : null;
  const msgs = (call && call.messages) || [];
  const hasEn = msgs.some((m) => m.text_en);
  const lang = callerLang === "en" && hasEn ? "en" : "orig";
  const statusCls = c.status === "open" ? "open" : c.status;

  let note;
  if (c.status === "approved") {
    note = c.patient_id
      ? "Approved · patient record #" + c.patient_id
      : "Approved. No patient record: the date of birth is missing.";
  } else if (c.status === "declined") {
    note = "Declined. Personal data was removed; the number is kept.";
  } else {
    note = "A new caller stays here until staff verify the details and approve. Approval creates or links exactly one patient.";
  }

  return (
    <div className="card">
      <div className="detail-head">
        <div className="d-ava">{initials(c.name)}</div>
        <div className="d-main">
          <h2>
            {c.name || "Unknown caller"}{" "}
            <span className={"badge " + statusCls}>
              {c.status === "open" ? "Needs approval" : label(c.status)}
            </span>
          </h2>
          <div className="d-sub">
            {fmtPhone(c.phone)} · {c.total_calls} call{c.total_calls === 1 ? "" : "s"} · last call {fmtDate(c.last_call_at)}
          </div>
        </div>
        {c.status === "open" && (
          <div className="d-actions">
            <button className="btn decline" disabled={deciding === c.id} onClick={() => decide(c.id, "declined")}>Decline</button>
            <button className="btn brand" onClick={() => openApprove(c.id)}>✓ Approve patient</button>
          </div>
        )}
      </div>

      <div className="detail-body">
        <div className="section-card">
          <div className="section-head"><h3>Caller summary</h3><span className="spacer" /></div>
          {d
            ? <p className="section-note" style={{ margin: 0, whiteSpace: "pre-wrap" }}>{call && call.summary ? call.summary : "No summary saved."}</p>
            : <div className="loading">Loading…</div>}
        </div>

        <div className="section-card">
          <div className="section-head"><h3>Requests</h3><span className="spacer" /></div>
          {call && (call.callbacks || []).length
            ? call.callbacks.map((cb) => (
                <div className="fact" key={cb.id} style={{ marginBottom: 8 }}>
                  <span>{label(cb.urgency)} · {label(cb.status)}</span>
                  <b>{cb.issue}{cb.preferred_slot ? " · " + cb.preferred_slot : ""}</b>
                </div>
              ))
            : <p className="section-note" style={{ margin: 0 }}>No follow-up request on the latest call.</p>}
        </div>

        <div className="section-card">
          <div className="section-head"><h3>Registration</h3><span className="spacer" /></div>
          <p className="section-note" style={{ margin: 0 }}>{note}</p>
        </div>

        <div className="section-card">
          <div className="section-head">
            <h3>Latest conversation</h3><span className="spacer" />
            {hasEn && (
              <div className="seg">
                <button className={lang === "en" ? "on" : ""} onClick={() => setCallerLang("en")}>English</button>
                <button className={lang === "orig" ? "on" : ""} onClick={() => setCallerLang("orig")}>Original</button>
              </div>
            )}
          </div>
          <div className="bubbles" style={{ padding: 0, maxHeight: 380 }}>
            {msgs.map((m, i) => (
              <div className={"bubble " + (m.role === "bot" ? "bot" : "patient")} key={i}>
                {lang === "en" ? (m.text_en || m.text) : m.text}
              </div>
            ))}
            {msgs.length === 0 && <p className="section-note" style={{ margin: 0, padding: 16 }}>No lines saved for this call.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function NewCallersView() {
  const { data, search, callerFilter, setCallerFilter, selectedCaller, setSelectedCaller, ensureCaller } = useDash();
  const all = data.callers || [];
  const n = { open: 0, approved: 0, declined: 0, all: all.length };
  all.forEach((c) => { if (n[c.status] !== undefined) n[c.status]++; });

  const chips = [["open", "Waiting"], ["approved", "Approved"], ["declined", "Declined"], ["all", "All"]];
  const list = all.filter((c) => (callerFilter === "all" || c.status === callerFilter) && matchesSearch(c, ["name", "phone"], search));
  const current = list.find((x) => x.id === selectedCaller) || list[0];

  useEffect(() => { if (current) ensureCaller(current.id); }, [current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!list.length) {
    return (
      <>
        <div className="chips">
          {chips.map(([f, t]) => (
            <button key={f} className={"chip" + (callerFilter === f ? " active" : "")} onClick={() => setCallerFilter(f)}>
              {t} <span style={{ opacity: .6 }}>{n[f]}</span>
            </button>
          ))}
        </div>
        <EmptyState icon={<CheckCircle2 size={28} />} title="All caught up" text="No callers in this list." />
      </>
    );
  }

  return (
    <>
      <div className="chips">
        {chips.map(([f, t]) => (
          <button key={f} className={"chip" + (callerFilter === f ? " active" : "")} onClick={() => setCallerFilter(f)}>
            {t} <span style={{ opacity: .6 }}>{n[f]}</span>
          </button>
        ))}
      </div>
      <div className="layout">
        <div className="list-card">
          <div className="list-head2"><span>Callers ({list.length})</span><span>Latest</span></div>
          {list.map((x) => {
            const cls = x.status === "open" ? "open" : x.status;
            return (
              <button key={x.id} className={"patient-row" + (x.id === current.id ? " active" : "")} onClick={() => setSelectedCaller(x.id)}>
                <span className="p-ava">{initials(x.name)}</span>
                <span className="p-body">
                  <span className="p-name">{x.name || "Unknown caller"}</span>
                  <span className="p-sub">{fmtPhone(x.phone)}</span>
                </span>
                <span className={"badge " + cls}>{label(x.status)}</span>
                <span className="p-chev">›</span>
              </button>
            );
          })}
        </div>
        <CallerDetail c={current} />
      </div>
    </>
  );
}
