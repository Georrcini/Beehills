"use client"

import { ChevronDownIcon } from "lucide-react"
import Image from "next/image"
import { useId, useState, type ReactNode } from "react"
import { cn } from "cn"

import { UnavailableControl, muted } from "@/components/admin/dashboard/unavailable-control"
import { AvailabilityToggle } from "@/components/admin/products/availability-toggle"
import { productFormCopy as copy, waitingFor } from "@/lib/admin/products/sample-products"
import type { Availability, ProductDetail } from "@/lib/admin/products/types"
import { siteContent } from "@/lib/content/site-content"

/*
 * Add / edit product form (Admin — Add edit product.pdf). Every field can be
 * typed into, ticked or switched IN THIS BROWSER ONLY — nothing is saved,
 * uploaded or sent, and no success message is ever shown. Save, Preview,
 * Duplicate, Archive and Upload are disabled ("coming soon").
 *
 * Approved: /admin/products/new uses the same form, empty, without the
 * edit-only parts (Performance, Archive, the waiting-customers note).
 * "Email the waitlist…" is shown ticked and disabled — the approved workflow
 * emails automatically when a product becomes Available (backend, later).
 * Images are the project's own sample photos; drag-to-reorder is not built.
 */
const note = siteContent.comingSoon.toLowerCase()
const inputClass =
  "h-[43.5px] w-full rounded-[12px] border border-hairline/50 bg-white px-3 text-[14px] font-medium text-ink outline-none placeholder:text-ink-placeholder focus-visible:border-forest focus-visible:ring-2 focus-visible:ring-ring/30"
const card = "rounded-card bg-surface p-6"
const cardTitle = "text-[18px] leading-6 font-bold tracking-[-0.02em] text-ink"

export function ProductForm({ product, mode }: { product: ProductDetail; mode: "edit" | "new" }) {
  const [form, setForm] = useState(product)
  const [selectedImage, setSelectedImage] = useState(0)
  const set = <K extends keyof ProductDetail>(key: K, value: ProductDetail[K]) => setForm((current) => ({ ...current, [key]: value }))
  const waiting = mode === "edit" ? waitingFor(product.id) : 0

  return (
    <div className="mt-[22px] grid grid-cols-[minmax(0,1fr)_280px] items-start gap-5">
      <div className="flex min-w-0 flex-col gap-5">
        {/* Basic details */}
        <section aria-labelledby="pf-basic" className={card}>
          <h2 id="pf-basic" className={cardTitle}>
            {copy.basic.title}
          </h2>
          <div role="group" aria-labelledby="pf-type-label" className="mt-[17px]">
            <p id="pf-type-label" className="text-[13px] leading-[18px] font-semibold text-ink">
              {copy.basic.productType}
            </p>
            <div className="mt-1.5 flex gap-2">
              {(["single", "gift-set"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  aria-pressed={form.productType === type}
                  onClick={() => set("productType", type)}
                  className={cn(
                    "h-[43px] rounded-full border px-4 text-[14px] font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    form.productType === type ? "border-forest bg-forest text-surface" : "border-hairline/60 bg-surface text-ink"
                  )}
                >
                  {type === "single" ? copy.basic.single : copy.basic.giftSet}
                </button>
              ))}
            </div>
          </div>
          <Field label={copy.basic.name}>
            {(id) => <input id={id} value={form.name} onChange={(e) => set("name", e.target.value)} className={inputClass} />}
          </Field>
          <Field label={copy.basic.shortLine}>
            {(id) => <input id={id} value={form.shortLine} onChange={(e) => set("shortLine", e.target.value)} className={inputClass} />}
          </Field>
          <Field label={copy.basic.description}>
            {(id) => (
              <textarea
                id={id}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                className={cn(inputClass, "h-[108px] resize-y py-2.5 text-[13.5px] leading-[19px]")}
              />
            )}
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label={copy.basic.category}>
              {(id) => <Select id={id} value={form.category} options={known(product.category)} onChange={(v) => set("category", v)} />}
            </Field>
            <Field label={copy.basic.collections}>
              {(id) => <Select id={id} value={form.collections} options={known(product.collections)} onChange={(v) => set("collections", v)} />}
            </Field>
            <Field label={copy.basic.tags}>
              {(id) => <input id={id} value={form.tags} onChange={(e) => set("tags", e.target.value)} className={inputClass} />}
            </Field>
          </div>
        </section>

        {/* Images */}
        <section aria-labelledby="pf-images" className={card}>
          <div className="flex items-center justify-between gap-4">
            <h2 id="pf-images" className={cardTitle}>
              {copy.images.title}
            </h2>
            <p className="text-[13px] text-ink-muted">{copy.images.hint}</p>
          </div>
          <div role="group" aria-label={copy.images.sampleNote} className="mt-[17.5px] flex gap-3">
            {form.images.map((image, i) => (
              <button
                key={image.src}
                type="button"
                aria-pressed={selectedImage === i}
                aria-label={`Select image ${i + 1}${i === 0 ? " (cover)" : ""}`}
                title={copy.images.sampleNote}
                onClick={() => setSelectedImage(i)}
                className={cn(
                  "relative h-[145px] w-[146px] overflow-hidden rounded-[14px] border-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  selectedImage === i ? "border-forest" : "border-transparent"
                )}
              >
                <Image src={image.src} alt="" fill sizes="146px" className="object-cover" />
              </button>
            ))}
            <UnavailableControl
              label="Upload images"
              className="grid h-[145px] w-[146px] place-items-center rounded-[14px] border-2 border-dashed border-hairline/60 text-[14px] font-bold text-forest/45"
            >
              {copy.images.upload}
            </UnavailableControl>
          </div>
          {form.images.length > 0 && (
            <Field label={copy.images.alt}>
              {(id) => (
                <input
                  id={id}
                  value={form.images[selectedImage]?.alt ?? ""}
                  onChange={(e) =>
                    set(
                      "images",
                      form.images.map((image, i) => (i === selectedImage ? { ...image, alt: e.target.value } : image))
                    )
                  }
                  className={inputClass}
                />
              )}
            </Field>
          )}
        </section>

        {/* Pricing & tax */}
        <section aria-labelledby="pf-pricing" className={cn(card, "pb-[23px]")}>
          <h2 id="pf-pricing" className={cardTitle}>
            {copy.pricing.title}
          </h2>
          <div className="grid grid-cols-4 gap-x-3">
            <Field label={copy.pricing.price}>
              {(id) => <input id={id} inputMode="numeric" value={form.price} onChange={(e) => set("price", e.target.value)} className={inputClass} />}
            </Field>
            <Field label={copy.pricing.compareAt}>
              {(id) => (
                <input id={id} inputMode="numeric" value={form.compareAt} placeholder={copy.pricing.compareAtPlaceholder} onChange={(e) => set("compareAt", e.target.value)} className={inputClass} />
              )}
            </Field>
            <Field label={copy.pricing.cost}>
              {(id) => <input id={id} inputMode="numeric" value={form.cost} onChange={(e) => set("cost", e.target.value)} className={inputClass} />}
            </Field>
            <Field label={copy.pricing.gst}>
              {(id) => <Select id={id} value={form.gstRate} options={known(product.gstRate)} onChange={(v) => set("gstRate", v)} />}
            </Field>
            <Field label={copy.pricing.hsn} className="mt-3">
              {(id) => <input id={id} value={form.hsn} onChange={(e) => set("hsn", e.target.value)} className={inputClass} />}
            </Field>
          </div>
          <p className="mt-4 text-[13px] leading-[18px] text-ink-muted" title="The margin formula (before or after GST) is not confirmed yet.">
            {copy.pricing.marginLabel} <strong className="font-bold text-ink">{copy.pricing.marginValue}</strong>
            {copy.pricing.marginNote}
          </p>
        </section>

        {/* Availability */}
        <section aria-labelledby="pf-availability" className={cn(card, "pb-7")}>
          <h2 id="pf-availability" className={cardTitle}>
            {copy.availability.title}
          </h2>
          <p className="mt-[5px] text-[13px] leading-[18px] text-ink-muted">{copy.availability.subtitle}</p>
          <div className="mt-4">
            <AvailabilityToggle
              name="product-availability"
              label={copy.availability.title}
              value={form.availability}
              onChange={(value: Availability) => set("availability", value)}
              size="form"
            />
          </div>
          {mode === "edit" && form.availability && (
            <p aria-live="polite" className="mt-[17.5px] flex min-h-[42.5px] items-center rounded-[14px] bg-cream px-[14px] text-[14px] text-ink">
              {form.availability === "out-of-stock" && copy.availability.outOfStockNote(waiting)}
              {form.availability === "available" && copy.availability.availableNote(waiting)}
              {form.availability === "coming-soon" && copy.availability.comingSoonNote}
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field label={copy.availability.sku}>
              {(id) => <input id={id} value={form.sku} onChange={(e) => set("sku", e.target.value)} className={inputClass} />}
            </Field>
            <Field label={copy.availability.maxPerOrder}>
              {(id) => <input id={id} inputMode="numeric" value={form.maxPerOrder} onChange={(e) => set("maxPerOrder", e.target.value)} className={inputClass} />}
            </Field>
          </div>
          <label title={`${copy.availability.emailWaitlist} — automatic (${note})`} className="mt-[22px] flex w-fit cursor-not-allowed items-center gap-3 text-[14px] text-ink-placeholder">
            <input type="checkbox" checked readOnly disabled aria-label={`${copy.availability.emailWaitlist} (automatic, ${note})`} className="size-[17px] accent-forest opacity-50" />
            {copy.availability.emailWaitlist}
          </label>
        </section>

        {/* Size, burn time & shipping */}
        <section aria-labelledby="pf-size" className={card}>
          <h2 id="pf-size" className={cardTitle}>
            {copy.size.title}
          </h2>
          <div className="grid grid-cols-5 gap-3">
            <Field label={copy.size.diameter}>
              {(id) => <input id={id} inputMode="decimal" value={form.diameter} onChange={(e) => set("diameter", e.target.value)} className={inputClass} />}
            </Field>
            <Field label={copy.size.height}>
              {(id) => <input id={id} inputMode="decimal" value={form.height} onChange={(e) => set("height", e.target.value)} className={inputClass} />}
            </Field>
            <Field label={copy.size.burnTime}>
              {(id) => <input id={id} value={form.burnTime} onChange={(e) => set("burnTime", e.target.value)} className={inputClass} />}
            </Field>
            <Field label={copy.size.weight}>
              {(id) => <input id={id} inputMode="numeric" value={form.shippingWeight} onChange={(e) => set("shippingWeight", e.target.value)} className={inputClass} />}
            </Field>
            <Field label={copy.size.box}>
              {(id) => <Select id={id} value={form.shipsInBox} options={known(product.shipsInBox)} onChange={(v) => set("shipsInBox", v)} />}
            </Field>
          </div>
        </section>

        {/* Ingredients & care */}
        <section aria-labelledby="pf-ingredients" className={card}>
          <h2 id="pf-ingredients" className={cardTitle}>
            {copy.ingredients.title}
          </h2>
          <div className="mt-1.5">
            {form.ingredients.map((item, i) => (
              <Checkbox
                key={item.label}
                label={item.label}
                checked={item.checked}
                onChange={(checked) => set("ingredients", form.ingredients.map((entry, j) => (j === i ? { ...entry, checked } : entry)))}
              />
            ))}
          </div>
          <Field label={copy.ingredients.careNote} className="mt-1.5">
            {(id) => (
              <textarea id={id} value={form.careNote} onChange={(e) => set("careNote", e.target.value)} className={cn(inputClass, "h-[58px] resize-y py-2.5 text-[13.5px]")} />
            )}
          </Field>
        </section>

        {/* SEO */}
        <section aria-labelledby="pf-seo" className={card}>
          <h2 id="pf-seo" className={cardTitle}>
            {copy.seo.title}
          </h2>
          <Field label={copy.seo.url}>
            {(id) => <input id={id} value={form.seo.url} onChange={(e) => set("seo", { ...form.seo, url: e.target.value })} className={inputClass} />}
          </Field>
          <Field label={copy.seo.pageTitle}>
            {(id) => <input id={id} value={form.seo.title} onChange={(e) => set("seo", { ...form.seo, title: e.target.value })} className={inputClass} />}
          </Field>
          <Field label={copy.seo.description}>
            {(id) => (
              <textarea
                id={id}
                value={form.seo.description}
                onChange={(e) => set("seo", { ...form.seo, description: e.target.value })}
                className={cn(inputClass, "h-[57px] resize-y py-2.5 text-[13.5px]")}
              />
            )}
          </Field>
        </section>
      </div>

      {/* Right column */}
      <div className="flex flex-col gap-5">
        <section aria-labelledby="pf-status" className={card}>
          <h2 id="pf-status" className={cardTitle}>
            {copy.status.title}
          </h2>
          <div className="mt-[14px]">
            <Select id="pf-status-select" label={copy.status.title} value={form.status} options={known(product.status || "Active — on sale")} onChange={(v) => set("status", v)} />
          </div>
          <div className="mt-[5.5px]">
            <Checkbox label={copy.status.showInShop} checked={form.flags.showInShop} onChange={(v) => set("flags", { ...form.flags, showInShop: v })} />
            <Checkbox label={copy.status.featureOnHomepage} checked={form.flags.featureOnHomepage} onChange={(v) => set("flags", { ...form.flags, featureOnHomepage: v })} />
            <Checkbox label={copy.status.markNew} checked={form.flags.markNew} onChange={(v) => set("flags", { ...form.flags, markNew: v })} />
            <Checkbox label={copy.status.giftingBulk} checked={form.flags.giftingBulk} onChange={(v) => set("flags", { ...form.flags, giftingBulk: v })} />
          </div>
          <Field label={copy.status.publishOn} className="mt-1.5">
            {(id) => <input id={id} type="datetime-local" value={form.publishOn} onChange={(e) => set("publishOn", e.target.value)} className={inputClass} />}
          </Field>
        </section>

        {mode === "edit" && form.performance && (
          <section aria-labelledby="pf-performance" className={cn(card, "pb-4")}>
            <h2 id="pf-performance" className={cardTitle}>
              {copy.performance.title}
            </h2>
            <dl className="mt-1 text-[13.5px] leading-[27.8px] text-ink" aria-label="Performance (sample data)">
              {(
                [
                  [copy.performance.unitsSold, form.performance.unitsSold],
                  [copy.performance.revenue, form.performance.revenue],
                  [copy.performance.returns, form.performance.returns],
                  [copy.performance.pageViews, form.performance.pageViews],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="flex justify-between">
                  <dt>{label}</dt>
                  <dd className="font-bold">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {mode === "edit" && (
          <UnavailableControl
            label={`${copy.actions.archive} — ${product.name}`}
            wrapperClassName="mt-1 w-full"
            className="h-[44px] w-full rounded-full border border-[#703610]/30 text-[14px] font-bold text-[#703610]/45"
          >
            {copy.actions.archive}
          </UnavailableControl>
        )}
      </div>
    </div>
  )
}

/** The only option values the design shows; a new product starts on "Select…". */
function known(value: string) {
  return value ? [value] : []
}

function Field({ label, className, children }: { label: string; className?: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <div className={cn("mt-4 min-w-0", className)}>
      <label htmlFor={id} className="block text-[13px] leading-[18px] font-medium text-ink">
        {label}
      </label>
      <div className="mt-2">{children(id)}</div>
    </div>
  )
}

function Select({ id, label, value, options, onChange }: { id: string; label?: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <div className="relative">
      <select id={id} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={cn(inputClass, "appearance-none pr-9")}>
        <option value="">{copy.select}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <ChevronDownIcon aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink" strokeWidth={2.25} />
    </div>
  )
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex h-11 w-fit cursor-pointer items-center gap-3 text-[13.5px] whitespace-nowrap text-ink">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-[17px] accent-forest" />
      {label}
    </label>
  )
}

/* Header actions for the edit / new page (all disabled — nothing can be saved yet). */
export function ProductFormActions({ mode, name }: { mode: "edit" | "new"; name: string }) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      {mode === "edit" && (
        <>
          <UnavailableControl label={`${copy.actions.preview} — ${name}`} className={cn("h-[45px] px-5 text-[14px]", muted.outline)}>
            {copy.actions.preview}
          </UnavailableControl>
          <UnavailableControl label={`${copy.actions.duplicate} — ${name}`} className={cn("h-[45px] px-5 text-[14px]", muted.outline)}>
            {copy.actions.duplicate}
          </UnavailableControl>
        </>
      )}
      <UnavailableControl label={copy.actions.save} className={cn("h-[45px] px-5 text-[14px]", muted.primary)}>
        {copy.actions.save}
      </UnavailableControl>
    </div>
  )
}
