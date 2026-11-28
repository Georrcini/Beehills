import Image from "next/image"

import { BrandMark } from "@/components/site/brand-mark"
import { FooterLink } from "@/components/site/footer-link"
import { NewsletterForm } from "@/components/site/newsletter-form"
import { PaymentBadges } from "@/components/site/payment-badges"
import { Seal } from "@/components/site/seal"
import { SocialLinks } from "@/components/site/social-links"
import { illustrations } from "@/lib/content/images"
import { footerColumns, policyLinks } from "@/lib/content/navigation"
import { siteContent } from "@/lib/content/site-content"

/*
 * Footer — version B (used on every storefront page).
 * Forest panel (28px radius): newsletter + seal · brand and link columns ·
 * bottom bar · giant "BeeHills." wordmark with wildflowers · credit line.
 */
export function SiteFooter() {
  const { newsletter, contact, brand } = siteContent

  return (
    <footer className="container-site">
      <div className="@container relative overflow-hidden rounded-panel bg-forest text-on-forest">
        {/* Newsletter */}
        <section
          aria-labelledby="footer-newsletter-title"
          className="flex items-center justify-between border-b border-on-forest/18 px-16 pt-[72px] pb-[37px]"
        >
          <div className="flex flex-col gap-3.5">
            <p className="text-[13px] font-bold text-honey">{newsletter.eyebrow}</p>
            <h2
              id="footer-newsletter-title"
              className="w-[620px] font-heading text-[46px] leading-[1.08]"
            >
              {newsletter.titleLead}
              <span className="font-accent text-[51px] text-honey italic">
                {newsletter.titleAccent}
              </span>
            </h2>
            <NewsletterForm />
          </div>
          <Seal />
        </section>

        {/* Brand + link columns */}
        <div className="grid grid-cols-5 gap-10 px-16 py-12">
          <div className="flex flex-col gap-[18px]">
            <BrandMark tone="cream" size={54} />
            <p className="text-[14px] leading-[1.55] text-on-forest-subtle">{brand.blurb}</p>
            <SocialLinks />
          </div>

          {footerColumns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h3 className="text-eyebrow text-honey">{column.title}</h3>
              <ul className="mt-3 flex flex-col gap-3 text-[14.5px]">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <FooterLink link={link} />
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div>
            <h3 className="text-eyebrow text-honey">Contact</h3>
            <address className="mt-3 flex flex-col gap-3 text-[14.5px] not-italic">
              <span>{contact.whatsappLabel}</span>
              <span>{contact.email}</span>
              <span>{contact.address}</span>
              <span>{contact.hours}</span>
            </address>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="px-16">
          <div className="flex items-center justify-between border-t border-on-forest/18 py-[22px] text-[12.5px] text-on-forest-muted">
            <p>{siteContent.copyright}</p>
            <PaymentBadges tone="on-forest" />
            <nav aria-label="Policies">
              <ul className="flex gap-4">
                {policyLinks.map((link) => (
                  <li key={link.label}>
                    <FooterLink link={link} />
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        {/*
          Giant wordmark + wildflowers. Sized in container units relative to the
          1360px panel (254px type, 223px band, 56px inset at 1440), so it keeps
          the design's proportions on narrower desktops (1280px) instead of
          colliding with the wildflowers.
        */}
        <div className="relative h-[16.397cqw]" aria-hidden>
          <p className="absolute top-[1.029cqw] left-[4.118cqw] font-heading text-[18.676cqw] leading-[0.8] tracking-[-0.035em] whitespace-nowrap select-none">
            BeeHills<span className="text-honey">.</span>
          </p>
          <Image
            src={illustrations.footerWildflowers.src}
            alt=""
            width={illustrations.footerWildflowers.width}
            height={illustrations.footerWildflowers.height}
            className="absolute right-10 bottom-0"
          />
        </div>
      </div>

      {/* Credit line */}
      <div className="flex items-start justify-between pt-[18px] pb-8 text-[12.5px]">
        <p className="text-ink-muted">{siteContent.designCredit}</p>
        <a href="#top" className="text-forest hover:underline">
          {siteContent.backToTop}
        </a>
      </div>
    </footer>
  )
}
