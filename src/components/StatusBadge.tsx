import type { ElectionStatus } from "@/types/voting";

const STATUS_STYLES: Record<
  ElectionStatus,
  { label: string; dot: string; bg: string; text: string; border: string }
> = {
  draft: {
    label: "Upcoming / Draft",
    dot: "bg-amber-500",
    bg: "bg-amber-50",
    text: "text-amber-800",
    border: "border-amber-200",
  },
  active: {
    label: "Voting Open",
    dot: "bg-emerald-500 animate-pulse",
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    border: "border-emerald-200",
  },
  closed: {
    label: "Voting Closed",
    dot: "bg-rose-500",
    bg: "bg-rose-50",
    text: "text-rose-800",
    border: "border-rose-200",
  },
};

export function StatusBadge({ status }: { status: ElectionStatus }) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.draft;
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${style.bg} ${style.text} ${style.border}`}
    >
      <span className={`h-2 w-2 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}
