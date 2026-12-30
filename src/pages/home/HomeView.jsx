import { Activity, ArrowRight, FolderHeart, MessageSquare, MessageSquareText, Users, UserCog } from "lucide-react";
import { useDash } from "../../context.js";
import "./home.css";

const sections = [
  { view: "opd:replies", title: "Agent replies", description: "Manage what the voice agent says to callers.", icon: MessageSquareText },
  { view: "opd:answers", title: "Doctor answers", description: "Review and edit clinic-wide approved answers.", icon: MessageSquare },
  { view: "opd:new", title: "New callers", description: "Review callers and approve or decline registrations.", icon: Users },
  { view: "patient-management", title: "Patient management", description: "Find and permanently delete patients or callers.", icon: UserCog },
  { view: "patient-categories", title: "Patient categories", description: "Organise confirmed patients into custom groups.", icon: FolderHeart },
];

export default function HomeView() {
  const { goView } = useDash();

  return (
    <div className="home-dashboard">
      <section className="home-welcome">
        <div className="home-welcome-content">
          <span className="home-eyebrow"><Activity size={15} /> CLINIC WORKSPACE</span>
          <h2>Everything you need, in one place.</h2>
          <p>Manage your voice agent and stay on top of your callers and patient records.</p>
        </div>
        <div className="home-welcome-art" aria-hidden="true"><Activity size={48} strokeWidth={1.4} /></div>
      </section>
      <div className="home-section-heading">
        <div><h2>Quick access</h2><p>Choose a section to get started.</p></div>
      </div>
      <div className="home-grid">
        {sections.map(({ view, title, description, icon: Icon }) => (
          <button type="button" className="home-card" key={view} onClick={() => goView(view)}>
            <span className="home-card-icon"><Icon size={23} /></span>
            <span className="home-card-title">{title}</span>
            <span className="home-card-description">{description}</span>
            <span className="home-card-link">Open section <ArrowRight size={16} /></span>
          </button>
        ))}
      </div>
    </div>
  );
}
