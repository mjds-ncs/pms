import { Inbox } from 'lucide-react';

export default function EmptyState({ title = 'No records found', message }) {
  return (
    <div className="state">
      <Inbox size={28} aria-hidden="true" />
      <h3>{title}</h3>
      {message && <p>{message}</p>}
    </div>
  );
}
