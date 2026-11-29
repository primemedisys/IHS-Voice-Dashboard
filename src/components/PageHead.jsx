import { useDash } from "../context.js";
import { VIEW_META } from "../viewMeta.js";

export default function PageHead({ onSignOut }) {
  const { view, panel, search, setSearch, load } = useDash();
  const [title, sub] = VIEW_META[view];
  const doctor = panel === "doctor";
  const hideSearch = view === "answers" || view === "outbound-import";

  return (
    <header className="page-head">
      <div className="page-title">
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      <div className="head-tools">
        {!hideSearch && (
          <div className="search-wrap">
            <span>⌕</span>
            <input type="search" placeholder="Search name or phone" autoComplete="off"
                   value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        )}
        <span className={"role-chip" + (doctor ? " doctor" : "")}>{doctor ? "Doctor" : "Assistant"}</span>
        <button className="icon-btn" title="Refresh" onClick={() => load(true)}>⟳</button>
        <button className="icon-btn" title="Sign out" onClick={onSignOut}>⏻</button>
      </div>
    </header>
  );
}
