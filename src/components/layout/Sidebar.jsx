import { useState } from "react";
import {
  BellRing, CalendarDays, ChevronDown, Megaphone, PhoneCall,
  Stethoscope, UserCheck, UserRound, Activity, Home, Menu, X,
} from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { useDash } from "../../context.js";

const ICON = 16;

function SidebarNavigation({ onNavigate = () => {} }) {
  const { view, goView, panel, switchPanel, data } = useDash();
  const doctor = panel === "doctor";
  const item = (v, icon, text, badge) => (
    <button key={v} type="button" className={"nav-item" + (view === v || (v === "home" && ["opd:replies", "opd:answers", "opd:new", "patient-management"].includes(view)) ? " active" : "")} onClick={() => { goView(v); onNavigate(); }}>
      <span className="ico">{icon}</span><span className="grow">{text}</span>
      {badge != null && <span className="count">{badge}</span>}
    </button>
  );

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon"><Stethoscope size={21} /></div>
        <div><div className="brand-name">Clinic Desk</div><div className="brand-sub">Dr. Pushpak Samal</div></div>
      </div>
      <nav className="nav" aria-label="Main navigation">
        {item("home", <Home size={ICON} />, "Home")}
        {[
          ["OPD", "opd", "opd", [
            ["opd:patients", <UserCheck size={ICON} />, "Confirmed patients", (data.patients || []).filter(p => p.stage === "opd").length],
            ["opd:reminders", <CalendarDays size={ICON} />, "Outbound reminders"],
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
            ["calendar", <CalendarDays size={ICON} />, "Calendar"],
            ["clinic:callbacks", <PhoneCall size={ICON} />, "Callbacks", (data.callbacks || []).filter(c => c.status === "pending").length],
          ]],
          ["CAMPAIGNS", "", "campaigns", [
            ["campaigns:overview", <Activity size={ICON} />, "Overview"],
            ["campaigns:bulk", <Megaphone size={ICON} />, "Bulk campaigns"],
          ]],
        ].map(([title, dot, key, items]) => <div className="stage" key={key}>
          <button type="button" className={"stage-head" + (items.some(([v]) => v === view) ? " active" : "")} onClick={() => { goView(items[0][0]); onNavigate(); }}>
            <span className={"dot " + dot} style={key === "clinic" ? { background: "#d97a2b" } : key === "campaigns" ? { background: "#0e8a72" } : undefined} />
            <span className="label">{title}</span><span className="chev"><ChevronDown size={12} /></span>
          </button>
          <div className="stage-items">{items.map(([v, icon, text, count]) => item(v, icon, text, count))}</div>
        </div>)}
      </nav>
      <div className="side-foot">
        <div className="user">
          <div className="avatar">{doctor ? "PS" : "CA"}</div>
          <div><div className="user-name">{doctor ? "Dr. Pushpak Samal" : "Clinic Assistant"}</div><div className="user-role">{doctor ? "Doctor (admin)" : "Assistant"}</div></div>
        </div>
        <div className="panel-switch">
          <button type="button" className={doctor ? "on" : ""} onClick={() => switchPanel("doctor")}>Doctor panel</button>
          <button type="button" className={!doctor ? "on assistant" : "assistant"} onClick={() => switchPanel("assistant")}>Assistant panel</button>
        </div>
      </div>
    </aside>
  );
}

export default function Sidebar() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="desktop-sidebar"><SidebarNavigation /></div>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger asChild>
          <button className="mobile-nav-trigger" type="button" aria-label="Open navigation menu"><Menu size={20} /></button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px]" />
          <Dialog.Content className="mobile-nav-content fixed inset-y-0 left-0 z-50 w-[min(88vw,320px)] overflow-y-auto bg-white p-4 shadow-2xl outline-none">
            <Dialog.Title className="mobile-nav-brand">
              <span className="brand-icon"><Stethoscope size={21} /></span>
              <span><strong>Clinic Desk</strong><span>Dr. Pushpak Samal</span></span>
            </Dialog.Title>
            <Dialog.Description className="visually-hidden">Dashboard navigation</Dialog.Description>
            <Dialog.Close asChild><button type="button" aria-label="Close navigation" className="mobile-nav-close"><X size={18} /></button></Dialog.Close>
            <SidebarNavigation onNavigate={() => setOpen(false)} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
