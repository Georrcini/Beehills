import { BrandMark } from "@/components/site/brand-mark"
import { siteContent } from "@/lib/content/site-content"

/*
 * Circular honey seal from Footer version B (176px): curved Manrope ExtraBold
 * text, a dotted inner ring and the brand mark. Built in SVG (not an extracted
 * image) so the wording stays editable in lib/content/site-content.ts.
 */
const SIZE = 176
const CENTER = SIZE / 2
const TEXT_RADIUS = 65
/* Text starts at the lower-left ("RAW…") and runs clockwise, as in the PDF. */
const START_ANGLE = (152 * Math.PI) / 180

const startX = CENTER + TEXT_RADIUS * Math.cos(START_ANGLE)
const startY = CENTER + TEXT_RADIUS * Math.sin(START_ANGLE)
const oppositeX = CENTER - TEXT_RADIUS * Math.cos(START_ANGLE)
const oppositeY = CENTER - TEXT_RADIUS * Math.sin(START_ANGLE)
const CIRCLE_PATH = `M ${startX} ${startY} A ${TEXT_RADIUS} ${TEXT_RADIUS} 0 1 1 ${oppositeX} ${oppositeY} A ${TEXT_RADIUS} ${TEXT_RADIUS} 0 1 1 ${startX} ${startY}`
const CIRCUMFERENCE = 2 * Math.PI * TEXT_RADIUS

type SealProps = {
  className?: string
  /** Unique per page if more than one seal is rendered. */
  id?: string
}

export function Seal({ className, id = "beehills-seal" }: SealProps) {
  const pathId = `${id}-path`

  return (
    <div className={className} style={{ width: SIZE, height: SIZE, position: "relative" }}>
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={siteContent.sealText.replace(/·/g, "").replace(/\s+/g, " ").trim()}
      >
        <circle cx={CENTER} cy={CENTER} r={CENTER} className="fill-honey" />
        <circle
          cx={CENTER}
          cy={CENTER}
          r={50}
          fill="none"
          className="stroke-forest"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeDasharray="0.1 4"
        />
        <path id={pathId} d={CIRCLE_PATH} fill="none" />
        <text
          className="fill-forest font-sans"
          fontSize={12.5}
          fontWeight={800}
          aria-hidden
        >
          <textPath href={`#${pathId}`} textLength={CIRCUMFERENCE - 6} lengthAdjust="spacing">
            {siteContent.sealText}
          </textPath>
        </text>
      </svg>
      <BrandMark
        tone="forest"
        size={48}
        alt=""
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
      />
    </div>
  )
}
