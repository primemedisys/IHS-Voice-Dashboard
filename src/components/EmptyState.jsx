export default function EmptyState({ icon, title, text }) {
  return (
    <div className="card">
      <div className="empty">
        <div className="big">{icon}</div>
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
    </div>
  );
}
