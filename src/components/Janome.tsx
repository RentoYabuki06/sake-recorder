/** 利き猪口の底にある蛇の目模様 */
export function Janome({ className, scanning }: { className?: string; scanning?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={`${scanning ? "janome-scan" : ""} ${className ?? ""}`}>
      <circle cx="24" cy="24" r="18.5" fill="none" stroke="currentColor" strokeWidth="6" />
      <circle cx="24" cy="24" r="8" fill="currentColor" />
    </svg>
  );
}
