import { Loader2 } from 'lucide-react';

export default function LoadingState({ message = 'Loading records…' }) {
  return (
    <div className="state" role="status" aria-live="polite">
      <Loader2 size={22} className="spin" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}
