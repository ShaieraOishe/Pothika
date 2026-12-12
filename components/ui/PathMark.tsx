// The Pothika mark: a start ring joined to a destination dot by a dotted path.
// The same two marks label the planner fields and the pins on the map.
export function PathMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <circle cx="8" cy="8" r="4.5" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-teal" />
      <path
        d="M10.5 12 C 12 20, 20 12, 21.5 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="0.1 4"
        className="text-moss"
      />
      <circle cx="24" cy="24" r="5" fill="currentColor" className="text-forest" />
    </svg>
  );
}

export function StartMark() {
  return <span aria-hidden="true" className="block size-3.5 rounded-full border-[3.5px] border-teal bg-white" />;
}

export function EndMark() {
  return <span aria-hidden="true" className="block size-3.5 rounded-full bg-forest" />;
}
