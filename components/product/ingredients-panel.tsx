import Image from "next/image"
import { CheckIcon, XIcon } from "lucide-react"

import { productContent } from "@/lib/content/product"

/* Green "Three ingredients. Nothing else." panel with honeycomb photo (candles only). */
export function IngredientsPanel() {
  const { ingredients } = productContent

  return (
    <section className="container-site pt-[119px]" aria-labelledby="ingredients-title">
      <div className="grid h-[429px] grid-cols-[800fr_560fr] overflow-hidden rounded-panel bg-forest">
        <div className="pt-[72px] pl-[72px]">
          <h2 id="ingredients-title" className="font-heading text-[56px] leading-[1.1] text-on-forest">
            {ingredients.title}
            <em className="block font-accent text-[62px] leading-[1.05] font-normal text-honey">
              {ingredients.accent}
            </em>
          </h2>

          <div className="mt-9 grid grid-cols-[360px_1fr]">
            <IngredientList label={ingredients.insideLabel} items={ingredients.inside} tone="inside" />
            <IngredientList label={ingredients.neverLabel} items={ingredients.never} tone="never" />
          </div>
        </div>

        <div className="relative">
          <Image
            src={ingredients.image.src}
            alt={ingredients.image.alt}
            fill
            sizes="(min-width: 1440px) 560px, 40vw"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  )
}

function IngredientList({ label, items, tone }: { label: string; items: string[]; tone: "inside" | "never" }) {
  const Icon = tone === "inside" ? CheckIcon : XIcon
  return (
    <div>
      <h3 className="text-[12px] font-bold tracking-[0.12em] text-honey">{label}</h3>
      <ul className="mt-[13px] flex flex-col gap-3.5 text-[16px] text-on-forest">
        {items.map((item) => (
          <li key={item} className="flex items-center gap-[15px]">
            <Icon
              className={tone === "inside" ? "size-3.5 text-honey" : "size-3.5 text-on-forest-muted"}
              strokeWidth={2}
              aria-hidden
            />
            {item}
          </li>
        ))}
      </ul>
    </div>
  )
}
