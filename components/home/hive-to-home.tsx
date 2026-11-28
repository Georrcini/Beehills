import { HiveToHomeDiagram } from "@/components/sections/hive-to-home-diagram"
import { homeContent } from "@/lib/content/home"

/* "From hive to home": two-tone title, side note and the illustrated process diagram. */
export function HiveToHome() {
  const { hiveToHome } = homeContent

  return (
    <section className="container-site pt-[141px]" aria-labelledby="hive-title">
      <div className="flex items-end justify-between pr-[105px] pl-[90px]">
        <h2 id="hive-title" className="font-heading text-[68px] leading-[1.03] text-forest">
          {hiveToHome.title}
          <br />
          <em className="font-accent text-[76px] font-normal">{hiveToHome.accent}</em>
        </h2>
        <p className="mb-1.5 w-[340px] text-[15.5px] leading-[1.55] text-ink-muted">
          {hiveToHome.description}
        </p>
      </div>

      <div className="mt-[55px]">
        <HiveToHomeDiagram centre={hiveToHome.centre} steps={hiveToHome.steps} />
      </div>
    </section>
  )
}
