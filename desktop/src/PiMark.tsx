export default function PiMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 16 16"
    >
      <path d="M0 0h12v8H8V4H0V0Z" fill="#d88e7e" />
      <path d="M0 4h4v4h4v4H4v4H0V4Z" fill="#5e8cb0" />
      <rect fill="#e2b86b" height="8" width="4" x="12" y="8" />
    </svg>
  );
}
