import { Inbox } from "lucide-react";

export default function EmptyState({ title, text }) {
  return (
    <div className="rounded-xl border border-dashed bg-card px-4 py-10 text-center">
      <Inbox className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
      <p className="mt-3 font-medium">{title}</p>
      {text && <p className="mt-1 text-sm text-muted-foreground">{text}</p>}
    </div>
  );
}