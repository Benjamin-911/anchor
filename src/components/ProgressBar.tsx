export default function ProgressBar({
  covered,
  total,
}: {
  covered: number;
  total: number;
}) {
  const percent = total === 0 ? 0 : Math.round((covered / total) * 100);

  return (
    <div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-neutralTint"
        role="progressbar"
        aria-label="Course progress"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={covered}
        aria-valuetext={`${covered} of ${total} topics covered`}
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="mt-2 text-[13px] text-muted">
        <span className="font-medium text-ink">{covered}</span> of {total} covered
      </p>
    </div>
  );
}
