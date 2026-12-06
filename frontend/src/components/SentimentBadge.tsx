import type { SentimentLabel } from "@/types/sentiment";

export function SentimentBadge({
  sentiment,
  isDemo = false,
}: {
  sentiment: SentimentLabel;
  isDemo?: boolean;
}) {
  const styles: Record<SentimentLabel, string> = {
    Positive: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
    Negative: "bg-rose-500/15 text-rose-300 border-rose-500/35",
    Neutral: "bg-sky-500/15 text-sky-300 border-sky-500/35",
  };

  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[sentiment]}`}
      >
        {sentiment}
      </span>
      {isDemo && (
        <span className="inline-flex items-center rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
          DEMO DATA
        </span>
      )}
    </span>
  );
}
