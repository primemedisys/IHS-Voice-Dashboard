import { MAX_BUBBLES } from "../config.js";
import { useDash } from "../context.js";
import { fmtDateTime, label } from "../utils.js";

// backend returns newest first; show oldest → newest as "Call 1, Call 2 …"
export const callsOf = (detail) => (detail && detail.calls ? [...detail.calls].reverse() : []);

export function activeCallIndex(callIndex, id, calls) {
  if (!calls.length) return 0;
  const i = callIndex[id];
  return Number.isInteger(i) && i >= 0 && i < calls.length ? i : calls.length - 1;
}

export function CallsList({ id, calls, activeIdx }) {
  const { pickCall } = useDash();
  return (
    <div className="calls-list">
      {calls.map((call, i) => {
        const summary = call.summary ? String(call.summary).replace(/\s+/g, " ").slice(0, 120) : "No summary saved";
        return (
          <button key={call.call_id ?? i} className={"call-row" + (i === activeIdx ? " active" : "")} onClick={() => pickCall(id, i)}>
            <span className="c-name">Call {i + 1} · {fmtDateTime(call.started_at)}</span>
            <span className="c-sum">{summary}</span>
            <span className="c-msgs">{(call.messages || []).length} messages</span>
          </button>
        );
      })}
    </div>
  );
}

export function ConvoCard({ call }) {
  const { lang, setLang, showAll, showEarlier } = useDash();
  const msgs = call.messages || [];
  const key = call.call_id;
  const shown = showAll[key] ? msgs : msgs.slice(-MAX_BUBBLES);
  const hidden = msgs.length - shown.length;
  const hasEn = msgs.some((m) => m.text_en);

  return (
    <div className="convo-card">
      <div className="convo-head">
        <h3>Conversation</h3>
        <div className="seg">
          <button className={lang === "en" ? "on" : ""} disabled={!hasEn} onClick={() => setLang("en")}>English</button>
          <button className={lang === "orig" ? "on" : ""} onClick={() => setLang("orig")}>Original</button>
        </div>
      </div>
      <div className="bubbles">
        {hidden > 0 && (
          <button className="earlier" onClick={() => showEarlier(key)}>
            Show {hidden} earlier message{hidden === 1 ? "" : "s"}
          </button>
        )}
        {shown.length === 0 && <div className="loading">No lines saved for this call.</div>}
        {shown.map((m, i) => {
          const text = lang === "en" ? m.text_en || m.text : m.text;
          const untranslated = lang === "en" && !m.text_en && m.language && m.language !== "en";
          return (
            <div key={i} className={"bubble " + (m.role === "bot" ? "bot" : "caller")}>
              {text}
              {untranslated && <span className="lang-tag">{m.language} · not translated</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function RequestsCard({ call }) {
  const cb = (call.callbacks || [])[0];
  if (!cb) {
    return (
      <div className="panel-card">
        <h4>Requests</h4>
        <div className="summary-body empty">No follow-up request on this call.</div>
      </div>
    );
  }
  const rows = [
    ["Condition", cb.issue],
    ["Urgency", label(cb.urgency)],
    [cb.reason === "callback_request" ? "Preferred callback time" : cb.reason === "appointment_request" ? "Preferred appointment time" : "Preferred slot", cb.preferred_slot],
    ["Follow-up", label(cb.status)],
  ].filter((r) => r[1]);
  return (
    <div className="panel-card">
      <h4>Requests</h4>
      {rows.map(([k, v]) => (
        <div className="req" key={k}><span>{k}</span><b>{v}</b></div>
      ))}
    </div>
  );
}

export function SummaryCard({ call }) {
  const s = call.summary;
  return (
    <div className="panel-card">
      <h4>AI summary</h4>
      <div className={"summary-body" + (s ? "" : " empty")}>{s || "No summary saved for this call."}</div>
    </div>
  );
}
