/**
 * Read-only queries for the product detail page (existing Prisma schema only).
 * Components receive the plain types below, never Prisma models.
 *
 * Stock is read separately with a short cache lifetime: the page only uses it
 * to disable sizes and cap the quantity stepper. The cart action re-checks
 * stock on the server for every add.
 */
import { cacheLife, cacheTag } from "next/cache"

import { productKindFor, type ProductKind } from "@/lib/content/product"
import type { ProductCardData } from "@/lib/data/products"
import { prisma } from "@/lib/prisma"

export type ProductImageData = { id: string; src: string; alt: string; variantId: string | null }

export type ProductVariantData = { id: string; name: string; price: number }

export type ProductDetailData = {
  id: string
  slug: string
  name: string
  description: string | null
  kind: ProductKind
  categorySlugs: string[]
  images: ProductImageData[]
  variants: ProductVariantData[]
}

/** Available units per variant (onHand − reserved); null = no InventoryBalance row. */
export type VariantAvailability = Record<string, number | null>

export type ReviewData = {
  id: string
  rating: number
  title: string | null
  comment: string
  authorName: string | null
  verifiedPurchase: boolean
  createdAt: string
}

export type ReviewSummary = { average: number | null; count: number }

/** ACTIVE product with at least one ACTIVE variant, or null (→ not found). */
export async function getProductBySlug(slug: string): Promise<ProductDetailData | null> {
  "use cache"
  cacheLife("hours")
  cacheTag("products", `product:${slug}`)

  const product = await prisma.product.findFirst({
    where: { slug, status: "ACTIVE" },
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }, { createdAt: "asc" }],
        select: { id: true, imageUrl: true, altText: true, variantId: true },
      },
      variants: {
        where: { status: "ACTIVE" },
        orderBy: [{ price: "asc" }, { createdAt: "asc" }],
        select: { id: true, name: true, price: true },
      },
      categories: {
        where: { category: { isActive: true } },
        select: { category: { select: { slug: true } } },
      },
    },
  })

  if (!product || product.variants.length === 0) return null

  const activeVariantIds = new Set(product.variants.map((variant) => variant.id))
  const categorySlugs = product.categories.map((entry) => entry.category.slug)

  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    kind: productKindFor(categorySlugs),
    categorySlugs,
    // Images tied to an inactive variant are not shown.
    images: product.images
      .filter((image) => image.variantId === null || activeVariantIds.has(image.variantId))
      .map((image, index) => ({
        id: image.id,
        src: image.imageUrl,
        alt: image.altText ?? `${product.name} — image ${index + 1}`,
        variantId: image.variantId,
      })),
    variants: product.variants,
  }
}

export async function getVariantAvailability(variantIds: string[]): Promise<VariantAvailability> {
  "use cache"
  cacheLife("minutes")
  cacheTag("inventory")

  const balances = await prisma.inventoryBalance.findMany({
    where: { variantId: { in: variantIds } },
    select: { variantId: true, onHandQuantity: true, reservedQuantity: true },
  })
  const byVariant = new Map(balances.map((b) => [b.variantId, b.onHandQuantity - b.reservedQuantity]))
  return Object.fromEntries(variantIds.map((id) => [id, byVariant.get(id) ?? null]))
}

/** APPROVED reviews only (newest first) and their average / count. */
export async function getProductReviews(
  productId: string,
  limit = 12
): Promise<{ reviews: ReviewData[]; summary: ReviewSummary }> {
  "use cache"
  cacheLife("hours")
  cacheTag("reviews", `reviews:${productId}`)

  const where = { productId, status: "APPROVED" as const }
  const [rows, aggregate] = await Promise.all([
    prisma.productReview.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true,
        rating: true,
        title: true,
        comment: true,
        isVerified: true,
        orderItemId: true,
        createdAt: true,
        user: { select: { name: true } },
      },
    }),
    prisma.productReview.aggregate({ where, _avg: { rating: true }, _count: { _all: true } }),
  ])

  return {
    reviews: rows.map((row) => ({
      id: row.id,
      rating: row.rating,
      title: row.title,
      comment: row.comment,
      // First name only.
      authorName: row.user.name?.trim().split(/\s+/)[0] || null,
      // Only claimed when the review is flagged verified AND tied to an order item.
      verifiedPurchase: row.isVerified && row.orderItemId !== null,
      createdAt: row.createdAt.toISOString(),
    })),
    summary: { average: aggregate._avg.rating, count: aggregate._count._all },
  }
}

/**
 * Product suggestions: ACTIVE products sharing one of `categorySlugs`, then
 * other ACTIVE products (earliest first) to fill up to `limit`. Products in
 * `exclude` are never suggested — the current product ("You may also like")
 * or everything already in the cart ("Complete the glow").
 */
export async function getRelatedProducts(
  exclude: string | string[],
  categorySlugs: string[],
  limit = 4
): Promise<ProductCardData[]> {
  "use cache"
  cacheLife("hours")
  cacheTag("products")

  const excludeIds = typeof exclude === "string" ? [exclude] : exclude

  const select = {
    id: true,
    name: true,
    slug: true,
    images: {
      where: { variantId: null },
      orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }],
      take: 1,
      select: { imageUrl: true, altText: true },
    },
    variants: {
      where: { status: "ACTIVE" as const },
      orderBy: { price: "asc" as const },
      take: 1,
      select: { price: true },
    },
  }

  const sameCategory = categorySlugs.length
    ? await prisma.product.findMany({
        where: {
          status: "ACTIVE",
          id: { notIn: excludeIds },
          categories: { some: { category: { slug: { in: categorySlugs }, isActive: true } } },
        },
        orderBy: { createdAt: "asc" },
        take: limit,
        select,
      })
    : []

  const fill =
    sameCategory.length < limit
      ? await prisma.product.findMany({
          where: { status: "ACTIVE", id: { notIn: [...excludeIds, ...sameCategory.map((p) => p.id)] } },
          orderBy: { createdAt: "asc" },
          take: limit - sameCategory.length,
          select,
        })
      : []

  return [...sameCategory, ...fill]
    .filter((product) => product.variants.length > 0)
    .map((product) => {
      const image = product.images[0]
      return {
        id: product.id,
        slug: product.slug,
        name: product.name,
        href: `/shop/${product.slug}`,
        image: image ? { src: image.imageUrl, alt: image.altText ?? product.name } : null,
        fromPrice: product.variants[0].price,
      }
    })
}
