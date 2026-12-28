import { AlertCircle } from "lucide-react";

export default function CardError({ title, onRetry, className }) {
  return (
    <div className={"bg-surface border border-border rounded-2xl p-5 flex flex-col items-center justify-center text-center gap-2 min-h-[200px] " + (className || "")}>
      <AlertCircle className="text-danger" size={24} />
      <p className="text-sm font-semibold text-textPrimary">{title}</p>
      <p className="text-xs text-textMuted">Check your connection and try again.</p>
      <button
        onClick={onRetry}
        className="mt-1 bg-primary text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:opacity-90 transition-opacity"
      >
        Try again
      </button>
    </div>
  );
}