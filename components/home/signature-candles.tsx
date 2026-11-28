import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { SectionHeader } from "@/components/site/section-header"
import { ProductCard } from "@/components/shop/product-card"
import { getFeaturedProducts } from "@/lib/data/products"
import { formatPrice } from "@/lib/format"
import { homeContent } from "@/lib/content/home"

/*
 * "Signature candles": the first four ACTIVE products from the database.
 * While the catalogue is empty, the design's placeholder cards are shown
 * instead (clearly marked placeholders in lib/content/home.ts) — they are not
 * linked and carry "[₹ PRICE]" rather than invented prices.
 */
export async function SignatureCandles() {
  const { signature } = homeContent
  const products = await getFeaturedProducts(4)

  return (
    <section className="container-site pt-[120px]" aria-labelledby="signature-title">
      <SectionHeader
        eyebrow={signature.eyebrow}
        title={<span id="signature-title">{signature.title}</span>}
        titleClassName="text-ink leading-[1.27]"
        aside={
          <Link href={signature.cta.href} className={buttonVariants({ variant: "outline" })}>
            <span className="whitespace-pre">{signature.cta.label}</span>
          </Link>
        }
      />

      <div className="mt-[34px] grid grid-cols-4 gap-4">
        {products.length > 0
          ? products.map((product) => (
              <ProductCard
                key={product.id}
                name={product.name}
                href={product.href}
                image={product.image}
                priceLabel={formatPrice(product.fromPrice)}
              />
            ))
          : signature.placeholderProducts.map((product) => (
              <ProductCard
                key={product.name}
                name={product.name}
                subtitle={product.subtitle}
                priceLabel={product.price}
                badge={product.badge}
                image={product.image}
              />
            ))}
      </div>
    </section>
  )
}
