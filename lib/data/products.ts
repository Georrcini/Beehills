/**
 * Read-only product queries for the storefront (existing Prisma schema only).
 * Presentation components receive plain `ProductCardData`, never Prisma models.
 */
import { cacheLife, cacheTag } from "next/cache"

import { prisma } from "@/lib/prisma"

export type ProductCardData = {
  id: string
  slug: string
  name: string
  href: string
  image: { src: string; alt: string } | null
  /** Lowest active variant price, in the stored integer unit (see lib/format.ts). */
  fromPrice: number | null
}

export type ShopProduct = ProductCardData & {
  categorySlugs: string[]
  createdAt: number
}

export type ShopCategory = { slug: string; name: string }

/**
 * Every ACTIVE product with what the Shop grid needs. The catalogue is small,
 * so filtering and sorting happen in memory on this single cached result
 * (one cache entry instead of one per filter/sort combination).
 */
export async function getShopCatalogue(): Promise<ShopProduct[]> {
  "use cache"
  cacheLife("hours")
  cacheTag("products")

  const products = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      createdAt: true,
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        take: 1,
        select: { imageUrl: true, altText: true },
      },
      variants: {
        where: { status: "ACTIVE" },
        orderBy: { price: "asc" },
        take: 1,
        select: { price: true },
      },
      categories: {
        where: { category: { isActive: true } },
        select: { category: { select: { slug: true } } },
      },
    },
  })

  return products.map((product) => {
    const image = product.images[0]
    return {
      id: product.id,
      slug: product.slug,
      name: product.name,
      href: `/shop/${product.slug}`,
      image: image ? { src: image.imageUrl, alt: image.altText ?? product.name } : null,
      fromPrice: product.variants[0]?.price ?? null,
      categorySlugs: product.categories.map((entry) => entry.category.slug),
      createdAt: product.createdAt.getTime(),
    }
  })
}

/** Active categories for the Shop filter chips, in the order they were created. */
export async function getShopCategories(): Promise<ShopCategory[]> {
  "use cache"
  cacheLife("hours")
  cacheTag("products", "categories")

  return prisma.category.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "asc" },
    select: { slug: true, name: true },
  })
}

/**
 * Products for the homepage "Signature candles" row.
 *
 * The schema has no "featured" flag, so this returns the earliest-created
 * ACTIVE products. Cached and tagged "products" so it can be revalidated when
 * the catalogue changes.
 */
export async function getFeaturedProducts(limit = 4): Promise<ProductCardData[]> {
  "use cache"
  cacheLife("hours")
  cacheTag("products")

  const products = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    take: limit,
    select: {
      id: true,
      name: true,
      slug: true,
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        take: 1,
        select: { imageUrl: true, altText: true },
      },
      variants: {
        where: { status: "ACTIVE" },
        orderBy: { price: "asc" },
        take: 1,
        select: { price: true },
      },
    },
  })

  return products.map((product) => {
    const image = product.images[0]
    return {
      id: product.id,
      slug: product.slug,
      name: product.name,
      href: `/shop/${product.slug}`,
      image: image ? { src: image.imageUrl, alt: image.altText ?? product.name } : null,
      fromPrice: product.variants[0]?.price ?? null,
    }
  })
}
