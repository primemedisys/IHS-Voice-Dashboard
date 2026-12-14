import {
  BellRing, CalendarDays, ChevronDown, Megaphone, MessageSquare, PhoneCall,
  Stethoscope, UserCheck, UserRound, Users, Activity,
} from "lucide-react";
import { useDash } from "../context.js";
import { countCallers } from "../utils.js";

const ICON = 16;

export default function Sidebar() {
  const { view, goView, panel, switchPanel, data } = useDash();
  const counts = countCallers(data.callers);
  const doctor = panel === "doctor";
  const item = (v, icon, text, badge) => (
    <button key={v} className={"nav-item" + (view === v ? " active" : "")} onClick={() => goView(v)}>
      <span className="ico">{icon}</span><span className="grow">{text}</span>
      {badge != null && <span className="count">{badge}</span>}
    </button>
  );

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon"><Stethoscope size={21} /></div>
        <div>
          <div className="brand-name">Clinic Desk</div>
          <div className="brand-sub">Dr. Pushpak Samal</div>
        </div>
      </div>

      <nav className="nav">
        {[
          ["OPD", "opd", "opd", [
            ["opd:new", <Users size={ICON} />, "New callers", counts.open],
            ["opd:patients", <UserCheck size={ICON} />, "Confirmed patients", (data.patients || []).filter(p => p.stage === "opd").length],
            ["opd:reminders", <CalendarDays size={ICON} />, "Outbound reminders"],
            ["opd:answers", <MessageSquare size={ICON} />, "Doctor answers"],
          ]],
          ["PRE-OP", "preop", "pre_op", [
            ["pre_op:patients", <UserRound size={ICON} />, "Patients", (data.patients || []).filter(p => p.stage === "pre_op").length],
            ["pre_op:inbound", <PhoneCall size={ICON} />, "Inbound calls"],
            ["pre_op:reminders", <BellRing size={ICON} />, "Outbound reminders"],
          ]],
          ["POST-OP", "postop", "post_op", [
            ["post_op:patients", <UserRound size={ICON} />, "Patients", (data.patients || []).filter(p => p.stage === "post_op").length],
            ["post_op:inbound", <PhoneCall size={ICON} />, "Inbound calls"],
            ["post_op:reminders", <BellRing size={ICON} />, "Outbound reminders"],
          ]],
          ["TASKS", "", "clinic", [
            ["clinic:callbacks", <PhoneCall size={ICON} />, "Callbacks", (data.callbacks || []).filter(c => c.status === "pending").length],
          ]],
          ["CAMPAIGNS", "", "campaigns", [
            ["campaigns:overview", <Activity size={ICON} />, "Overview"],
            ["campaigns:bulk", <Megaphone size={ICON} />, "Bulk campaigns"],
          ]],
        ].map(([title, dot, key, items]) => <div className="stage" key={key}>
          <button className={"stage-head" + (view.startsWith(key + ":") ? " active" : "")} onClick={() => goView(items[0][0])}>
            <span className={"dot " + dot} style={key === "clinic" ? { background: "#d97a2b" } : key === "campaigns" ? { background: "#0e8a72" } : undefined} />
            <span className="label">{title}</span>
            <span className="chev"><ChevronDown size={12} /></span>
          </button>
          <div className="stage-items">{items.map(([v, icon, text, count]) => item(v, icon, text, count))}</div>
        </div>)}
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
