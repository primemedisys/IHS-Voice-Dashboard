import { useDash } from "../context.js";
import { countCallers } from "../utils.js";

export default function Sidebar() {
  const { view, goView, panel, switchPanel, data, toast } = useDash();
  const counts = countCallers(data.callers);
  const doctor = panel === "doctor";
  const item = (v, icon, text, badge) => (
    <button className={"nav-item" + (view === v ? " active" : "")} onClick={() => goView(v)}>
      <span className="ico">{icon}</span><span className="grow">{text}</span>
      {badge}
    </button>
  );

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">🦴</div>
        <div>
          <div className="brand-name">Clinic Desk</div>
          <div className="brand-sub">Dr. Pushpak Samal</div>
        </div>
      </div>

      <nav className="nav">
        {item("people", "👥", "People", <span className="nav-badge amber">{counts.open}</span>)}
        {item("patients", "✅", "Confirmed patients", <span className="nav-badge green">{counts.approved}</span>)}
        {item("reminders", "🗓", "Reminder calls")}

        {doctor && (
          <>
            <div className="nav-label">Doctor only</div>
            {item("outbound-import", "📤", "Outbound workspace")}
            {item("answers", "💬", "Approved answers")}
            <button className="nav-item locked" title="Comes with the bot-config phase"
                    onClick={() => toast("This section arrives with the bot-config phase.")}>
              <span className="ico">❓</span><span className="grow">Unanswered questions</span><span className="soon">soon</span>
            </button>
          </>
        )}
      </nav>

      <div className="side-foot">
        <div className="user">
          <div className="avatar">{doctor ? "PS" : "CA"}</div>
          <div>
            <div className="user-name">{doctor ? "Dr. Pushpak Samal" : "Clinic Assistant"}</div>
            <div className="user-role">{doctor ? "Doctor (admin)" : "Assistant"}</div>
          </div>
        </div>
        <div className="panel-switch">
          <button className={doctor ? "on" : ""} onClick={() => switchPanel("doctor")}>Doctor panel</button>
          <button className={!doctor ? "on assistant" : "assistant"} onClick={() => switchPanel("assistant")}>Assistant panel</button>
        </div>
      </div>
    </aside>
  );
}
