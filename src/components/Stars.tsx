export function Stars({ value, className = "" }: { value: number | null; className?: string }) {
  if (!value) return <span className={`text-xs text-muted ${className}`}>未評価</span>;
  return (
    <span role="img" aria-label={`5点中${value}点`} className={`tracking-wider text-star ${className}`}>
      {"★".repeat(value)}
      <span className="opacity-30">{"★".repeat(5 - value)}</span>
    </span>
  );
}

export function StarInput({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  return (
    <div role="group" aria-label="評価" className="-ml-1.5 flex">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`星${n}`}
          aria-pressed={value === n}
          onClick={() => onChange(value === n ? null : n)}
          className={`size-12 text-4xl leading-none ${value && n <= value ? "text-star" : "text-line"}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}
