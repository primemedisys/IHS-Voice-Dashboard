import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useDash } from "../context.js";
import { countCallers, fmtDate, fmtPhone, label, matchesSearch } from "../utils.js";
import EmptyState from "./EmptyState.jsx";
import { activeCallIndex, CallsList, callsOf, ConvoCard, RequestsCard, SummaryCard } from "./Conversation.jsx";

function DecisionCard({ person, onApprove }) {
  const { decide, deciding } = useDash();
  if (person.status === "approved") {
    return (
      <div className="panel-card">
        <h4>Decision</h4>
        <div className="note" style={{ background: "var(--green-soft)", color: "var(--green)" }}>
          Approved{person.patient_id ? " · patient record #" + person.patient_id : ""}.
          {person.patient_id ? "" : " No patient record: the date of birth is missing."}
        </div>
      </div>
    );
  }
  if (person.status === "declined") {
    return (
      <div className="panel-card">
        <h4>Decision</h4>
        <div className="note">Declined. Personal data was removed; the number is kept.</div>
      </div>
    );
  }
  return (
    <div className="panel-actions">
      <button className="btn approve" disabled={deciding === person.id} onClick={() => onApprove(person)}>✓ Approve person</button>
      <button className="btn decline" disabled={deciding === person.id} onClick={() => decide(person.id, "declined")}>✕ Decline person</button>
    </div>
  );
}

function PersonDetail({ person, onApprove }) {
  const { details, callIndex } = useDash();
  const d = details[person.id];
  if (!d) return <div className="detail-card"><div className="loading">Loading the conversation…</div></div>;

  const calls = callsOf(d);
  const idx = activeCallIndex(callIndex, person.id, calls);
  const call = calls[idx];
  if (!call) return <div className="detail-card"><div className="loading">No calls saved for this person yet.</div></div>;

  return (
    <div className="detail-card">
      <CallsList id={person.id} calls={calls} activeIdx={idx} />
      <div className="detail-grid">
        <ConvoCard call={call} />
        <aside className="side-panel">
          <RequestsCard call={call} />
          <SummaryCard call={call} />
          <DecisionCard person={person} onApprove={onApprove} />
        </aside>
      </div>
    </div>
  );
}

function PersonRow({ c, onApprove }) {
  const { openCaller, toggleCaller, decide, deciding } = useDash();
  const isOpen = openCaller === c.id;
  const decided = c.status === "approved" || c.status === "declined";
  const stop = (fn) => (e) => { e.stopPropagation(); fn(); };

  return (
    <div className={"person" + (isOpen ? " open" : "")}>
      <div className={"person-row" + (isOpen ? " open" : "") + (decided ? " decided" : "")}
           role="button" tabIndex={0} aria-expanded={isOpen}
           onClick={() => toggleCaller(c.id)}
           onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toggleCaller(c.id); } }}>
        <div className="cell person-cell">
          <span className="chev">▶</span>
          <span className={"pname" + (c.name ? "" : " unknown")}>{c.name || "Unknown caller"}</span>
        </div>
        <div className="cell phone-cell">{fmtPhone(c.phone)}</div>
        <div className="cell calls-cell">{c.total_calls}</div>
        <div className="cell last-cell">{fmtDate(c.last_call_at)}</div>
        <div className="cell status-cell"><span className={"badge " + c.status}>{label(c.status)}</span></div>
        <div className="cell decision">
          {decided ? (
            <button className="btn ghost sm" onClick={stop(() => toggleCaller(c.id))}>View</button>
          ) : (
            <>
              <button className="btn approve" disabled={deciding === c.id} onClick={stop(() => onApprove(c))}>Approve</button>
              <button className="btn decline" disabled={deciding === c.id} onClick={stop(() => decide(c.id, "declined"))}>Decline</button>
            </>
          )}
        </div>
      </div>
      {isOpen && <div className="person-detail"><PersonDetail person={c} onApprove={onApprove} /></div>}
    </div>
  );
}

export default function PeopleView() {
  const { data, filter, setFilter, search, decide, deciding, panel } = useDash();
  const [approving, setApproving] = useState(null);
  const n = countCallers(data.callers);
  const rows = (data.callers || [])
    .filter((c) => filter === "all" || c.status === filter)
    .filter((c) => matchesSearch(c, ["name", "phone"], search));

  const chips = [["open", "Open", n.open], ["approved", "Approved", n.approved], ["declined", "Declined", n.declined], ["all", "All", n.all]];

  return (
    <>
      <div className="chips">
        {chips.map(([f, text, count]) => (
          <button key={f} className={"chip" + (filter === f ? " active" : "")} onClick={() => setFilter(f)}>
            {text}<span className="n">{count}</span>
          </button>
        ))}
      </div>

      {!rows.length ? (
        <EmptyState icon={<CheckCircle2 size={28} />} title={filter === "open" ? "All caught up" : "Nothing here"}
          text={filter === "open" ? "No new callers are waiting. Everyone has been reviewed." : "Nothing matches this filter."} />
      ) : (
        <div className="card">
          <div className="list-head">
            <span>Person</span><span>Phone</span><span className="h-calls">Calls</span><span className="h-last">Last call</span><span>Status</span><span style={{ textAlign: "right" }}>Decision</span>
          </div>
          {rows.map((c) => <PersonRow key={c.id} c={c} onApprove={setApproving} />)}
        </div>
      )}
      {approving && <div className="overlay show"><form className="modal-card" onSubmit={async e => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget));
        const age = f.age === "" ? null : Number(f.age);
        const dob = f.dob || null;
        if (age == null && !dob) { alert("Enter an age or a date of birth."); return; }
        if (await decide(approving.id, "approved", { name: f.name.trim(), age, location: f.location.trim(), date_of_birth: dob, preferred_language: f.lang || null, updated_by: panel === "doctor" ? "Dr. Pushpak Samal" : "Clinic Assistant" })) setApproving(null);
      }}>
        <h2>Approve {approving.name || "this person"}</h2>
        <p className="modal-sub">Check the details. The name and age are used to verify the patient on later calls. Date of birth is optional: when added, the age is calculated from it.</p>
        <label>Full name<input className="field" name="name" defaultValue={approving.name || ""} required /></label>
        <label>Age (years)<input className="field" name="age" type="number" min="0" max="120" defaultValue={approving.age ?? ""} /></label>
        <label>Location / area<input className="field" name="location" maxLength="200" defaultValue={approving.location || ""} /></label>
        <label>Date of birth (optional)<input className="field" name="dob" type="date" defaultValue={approving.date_of_birth || ""} /></label>
        <label>Preferred language<select className="field" name="lang"><option value="">Default</option><option value="en">English</option><option value="hi">Hindi</option><option value="or">Odia</option></select></label>
        <div className="modal-actions"><button className="btn ghost" type="button" onClick={() => setApproving(null)}>Cancel</button><button className="btn brand" disabled={deciding === approving.id}>Approve person</button></div>
      </form></div>}
    </>
  );
}
