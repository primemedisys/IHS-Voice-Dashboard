import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useDash } from "../context.js";
import { fmtDateTime } from "../utils.js";
import InboundCallSummaries from "./InboundCallSummaries.jsx";
import "./inbound-call-history.css";

/** One call opens automatically; multiple calls begin collapsed. */
export default function InboundCallHistory({ calls, callerId, renderBadge }) {
  const { canLeave } = useDash();
  const [openId, setOpenId] = useState(null);
  const [language, setLanguage] = useState("en");
  const hasEn = calls.some(call => (call.messages || []).some(message => message.text_en));
  const lang = language === "en" && hasEn ? "en" : "orig";

  useEffect(() => {
    // Preserve an open single call if a new call arrives during editing.
    if (calls.length === 1) setOpenId(calls[0].call_id);
  }, [calls.length, calls[0]?.call_id]);

  function toggle(callId) {
    if (openId && openId !== callId && !canLeave()) return;
    if (openId === callId && !canLeave()) return;
    setOpenId(openId === callId ? null : callId);
  }

  if (!calls.length) return <p className="section-note" style={{ margin: 0 }}>No inbound calls yet.</p>;
  return <>
    {hasEn && <div className="inbound-history-toolbar">
      <div className="seg" aria-label="Conversation language">
        <button type="button" className={lang === "en" ? "on" : ""} aria-pressed={lang === "en"} onClick={() => setLanguage("en")}>English</button>
        <button type="button" className={lang === "orig" ? "on" : ""} aria-pressed={lang === "orig"} onClick={() => setLanguage("orig")}>Original</button>
      </div>
    </div>}
    <div className="inbound-history-list">
      {calls.map((call, index) => {
        const expanded = calls.length === 1 || openId === call.call_id;
        const contentId = `inbound-call-${call.call_id}`;
        const heading = <><span className="inbound-history-name">Inbound call {index + 1}</span>
          <span className="inbound-history-meta">{renderBadge?.(call)}<span>{fmtDateTime(call.started_at)}{call.started_at ? " IST" : ""}</span></span></>;
        return <article className="outbound-history-call" key={call.call_id}>
          {calls.length > 1
            ? <button type="button" className="outbound-history-call-head inbound-history-toggle" aria-expanded={expanded} aria-controls={contentId} onClick={() => toggle(call.call_id)}>
                {heading}<ChevronDown size={17} className={expanded ? "inbound-history-chevron open" : "inbound-history-chevron"} />
              </button>
            : <div className="outbound-history-call-head">{heading}</div>}
          {expanded && <div id={contentId}>
            <InboundCallSummaries key={call.call_id} call={call} callerId={callerId} />
            <div className="bubbles outbound-history-bubbles">
              {(call.messages || []).length ? call.messages.map((message, i) =>
                <div key={message.seq ?? i} className={"bubble " + (message.role === "bot" ? "bot" : "patient")}>
                  {lang === "en" ? (message.text_en || message.text) : (message.text || message.text_en)}
                </div>
              ) : <p className="section-note">No transcript available.</p>}
            </div>
          </div>}
        </article>;
      })}
    </div>
  </>;
}
