import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { siteContent } from "@/lib/content/site-content"

/*
 * Footer newsletter form. There is no newsletter backend yet, so the controls
 * keep their designed appearance but are disabled, and the helper line states
 * that sign-up opens soon. No input is collected or discarded.
 */
export function NewsletterForm() {
  const { newsletter } = siteContent

  return (
    <div className="flex flex-col gap-3.5">
      <form className="flex gap-2 pt-2" aria-describedby="newsletter-helper">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <Input
          id="newsletter-email"
          type="email"
          variant="pill-dark"
          placeholder={newsletter.placeholder}
          disabled
          className="w-[380px] disabled:cursor-not-allowed disabled:opacity-100"
        />
        <span title={newsletter.unavailableNote} className="inline-flex">
          <Button
            type="submit"
            variant="secondary"
            size="lg"
            disabled
            className="whitespace-pre disabled:cursor-not-allowed disabled:opacity-100"
          >
            {newsletter.submitLabel}
          </Button>
        </span>
      </form>
      <p id="newsletter-helper" className="text-[12.5px] text-on-forest-muted">
        {newsletter.helper} <span className="text-honey">{newsletter.unavailableNote}</span>
      </p>
    </div>
  )
}
