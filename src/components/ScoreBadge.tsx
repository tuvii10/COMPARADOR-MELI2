"use client";

interface ScoreBadgeProps {
  score: number; // 0-1
  size?: "sm" | "md" | "lg";
}

/**
 * Badge visual del score calculado por la app (0-100).
 * El color varía según el rango del score.
 */
export function ScoreBadge({ score, size = "md" }: ScoreBadgeProps) {
  const displayScore = Math.round(score * 100);

  const colorClass =
    displayScore >= 75
      ? "bg-green-100 text-green-800 ring-green-200"
      : displayScore >= 55
        ? "bg-yellow-100 text-yellow-800 ring-yellow-200"
        : "bg-red-100 text-red-800 ring-red-200";

  const sizeClass =
    size === "lg"
      ? "text-2xl font-black px-4 py-2"
      : size === "sm"
        ? "text-xs font-bold px-2 py-0.5"
        : "text-sm font-bold px-3 py-1";

  return (
    <span
      className={`inline-flex items-center rounded-full ring-1 ${colorClass} ${sizeClass}`}
      title="Score calculado por la app (no oficial)"
    >
      {displayScore}
      <span className="ml-0.5 opacity-60 text-[0.6em]">/100</span>
    </span>
  );
}
