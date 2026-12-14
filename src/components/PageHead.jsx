import { LogOut, RefreshCw, Search } from "lucide-react";
import { useDash } from "../context.js";
import { VIEW_META } from "../viewMeta.js";

export default function PageHead({ onSignOut }) {
  const { view, panel, search, setSearch, load } = useDash();
  const [title, sub] = VIEW_META[view] || ["Clinic Desk", ""];
  const doctor = panel === "doctor";
  const hideSearch = view === "answers" || view === "outbound-import" || view === "stages" || view === "campaigns:bulk" || view === "campaigns:overview";

  return (
    <header className="page-head">
      <div className="page-title">
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      <div className="head-tools">
        {!hideSearch && (
          <div className="search-wrap">
            <span><Search size={15} /></span>
            <input type="search" placeholder="Search name or phone" autoComplete="off"
                   value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        )}
        <span className="role-chip">{doctor ? "Doctor" : "Assistant"}</span>
        <button className="icon-btn" title="Refresh" onClick={() => load(true)}><RefreshCw size={15} /></button>
        <button className="icon-btn" title="Sign out" onClick={onSignOut}><LogOut size={15} /></button>
      </div>
    </header>
  );
}
