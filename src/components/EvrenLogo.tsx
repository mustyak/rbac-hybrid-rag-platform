export function EvrenLogo({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M14 2L24 7.8V20.2L14 26L4 20.2V7.8L14 2Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
        className="text-teal-500"
      />
      <path
        d="M14 2V26M4 7.8L24 20.2M24 7.8L4 20.2"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        className="text-teal-400/80"
      />
      <circle cx="14" cy="14" r="3.2" fill="currentColor" className="text-teal-400" />
    </svg>
  )
}
