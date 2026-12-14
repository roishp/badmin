import type { SkillLevel } from "@/db/schema";

const LEVEL_STYLES: Record<
  SkillLevel,
  { bg: string; text: string; border: string }
> = {
  Beginner: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
  },
  Intermediate: {
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-200",
  },
  Pro: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
  },
};

export function SkillBadge({ level }: { level: SkillLevel | null }) {
  if (!level) {
    return (
      <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700">
        Belum Diatur
      </span>
    );
  }

  const style = LEVEL_STYLES[level];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.bg} ${style.text} ${style.border}`}
    >
      {level}
    </span>
  );
}
