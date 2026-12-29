import { useEffect, useState } from "react";
import { useDash } from "../context.js";
import "./patient-categories.css";

export default function PatientCategoryTags({ patientId }) {
  const { api, goView } = useDash();
  const [categories, setCategories] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    setCategories(null); setError(false);
    api.get(`/staff/patients/${patientId}/categories`)
      .then(rows => { if (active) setCategories(rows); })
      .catch(err => { if (active && err.status !== 401) setError(true); });
    return () => { active = false; };
  }, [api, patientId]);
  return <div className="patient-categories-profile">
    <div><span className="patient-categories-label">Categories</span>
      <div className="patient-categories-tags">
        {error ? <span className="patient-categories-muted">Could not load categories</span>
          : categories === null ? <span className="patient-categories-muted">Loading…</span>
            : categories.length ? categories.map(category => <span className="patient-category-tag" key={category.id}>{category.name}</span>)
              : <span className="patient-categories-muted">No categories assigned</span>}
      </div>
    </div>
    <button type="button" className="btn ghost sm" onClick={() => goView("patient-categories")}>Manage categories</button>
  </div>;
}
