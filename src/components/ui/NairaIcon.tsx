import * as React from 'react'

/**
 * The naira sign as an icon, a drop-in for lucide's DollarSign: Bayscom works in naira.
 * Sized by className (w-4 h-4 …) and coloured by currentColor, like the other icons.
 */
export const NairaIcon = React.forwardRef<SVGSVGElement, React.SVGProps<SVGSVGElement> & { size?: number | string; strokeWidth?: number | string; absoluteStrokeWidth?: boolean }>(
  ({ size = 24, strokeWidth: _sw, absoluteStrokeWidth: _asw, className, ...props }, ref) => (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      {/* N with the two bars of ₦ */}
      <path d="M7 19V5l10 14V5" />
      <path d="M4 10h16" />
      <path d="M4 14h16" />
    </svg>
  ),
)
NairaIcon.displayName = 'NairaIcon'

export default NairaIcon
