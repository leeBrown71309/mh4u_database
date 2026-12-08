import { useLingui } from "@lingui/react/macro";

/** Game colours of the sharpness levels: red, orange, yellow, green, blue, white, purple. */
const SHARPNESS_COLORS = ["#d94040", "#e8873a", "#e8d03a", "#5cc85a", "#3a8be8", "#f2f2f2", "#b04ae8"];
/** Total length of a full bar in the source unit, used to keep bars comparable between weapons. */
const MAX_LENGTH = 70;

function Bar({ segments, height }: { segments: number[]; height: number }) {
  const total = Math.max(MAX_LENGTH, segments.reduce((sum, value) => sum + value, 0));
  return (
    <div className="flex overflow-hidden rounded-[3px] bg-surface-3" style={{ height }}>
      {segments.map((value, index) =>
        value > 0 ? (
          <div key={index} style={{ width: `${(value / total) * 100}%`, background: SHARPNESS_COLORS[index] }} />
        ) : null,
      )}
    </div>
  );
}

export function SharpnessBar({ sharpness, compact = false }: { sharpness: [number[], number[]]; compact?: boolean }) {
  const { t } = useLingui();
  const [base, plus] = sharpness;
  if (compact) {
    return (
      <div className="w-24" title={t`Sharpness`}>
        <Bar segments={base} height={6} />
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[6.5rem_1fr] items-center gap-3 text-xs text-muted">
        <span>{t`Sharpness`}</span>
        <Bar segments={base} height={12} />
      </div>
      <div className="grid grid-cols-[6.5rem_1fr] items-center gap-3 text-xs text-muted">
        <span>{t`Sharpness +1`}</span>
        <Bar segments={plus} height={12} />
      </div>
    </div>
  );
}
