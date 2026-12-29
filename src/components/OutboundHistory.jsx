import { useState } from "react";
import { fmtDateTime } from "../utils.js";

function CallHistoryItem({ call, index }) {
  const [language, setLanguage] = useState("en");
  const messages = call.messages || [];

  return (
    <article className="outbound-history-call">
      <div className="outbound-history-call-head">
        <b>Call {index + 1}</b>
        <span>{fmtDateTime(call.started_at)}{call.started_at ? " IST" : ""}</span>
      </div>
      {call.attempt_outcome === "voicemail" && <p><b>Possible voicemail · Patient not reached</b></p>}
      <div className="outbound-history-summary">
        <div><b>Summary</b><br />{call.attempt_outcome === "voicemail" ? "A possible voicemail greeting was detected." : call.summary || "Summary not available."}</div>
      </div>
      <div className="convo-head">
        <h3>Conversation</h3>
        <div className="seg" aria-label="Conversation language">
          <button type="button" className={language === "en" ? "on" : ""} aria-pressed={language === "en"} onClick={() => setLanguage("en")}>English</button>
          <button type="button" className={language === "orig" ? "on" : ""} aria-pressed={language === "orig"} onClick={() => setLanguage("orig")}>Original</button>
        </div>
      </div>
      <div className="bubbles outbound-history-bubbles">
        {messages.length ? messages.map((message, i) => (
          <div key={message.seq ?? i} className={"bubble " + (message.role === "bot" ? "bot" : "patient")}>
            {language === "en" ? message.text_en || message.text : message.text || message.text_en}
          </div>
        )) : <p className="section-note">No transcript available.</p>}
      </div>
    </article>
  );
}

export default function OutboundHistory({ name, rows, error, onClose }) {
  return (
    <section className="card outbound-history" aria-label="Outbound call history">
      <div className="outbound-history-head">
        <div>
          <div className="outbound-history-kicker">Call history</div>
          <h2>{name || "Unknown patient"} · outbound</h2>
          <p>Answered calls with a voice stream. Missed attempts may not appear here.</p>
        </div>
        <button type="button" className="btn ghost sm" onClick={onClose}>Close</button>
      </div>
      {error ? <p className="inline-error" role="alert">{error}</p>
        : rows === null ? <div className="loading">Loading conversations…</div>
          : rows.length ? rows.map((call, i) => <CallHistoryItem key={call.call_id ?? i} call={call} index={i} />)
            : <p className="section-note">No answered calls recorded yet.</p>}
    </section>
  );
}
