/**
 * Reads the visitor's cart into the cart read model (lib/cart/cart-view.ts).
 *
 * Shared by the cart page heading and the header badge (lib/data/cart.ts), so
 * both always show the same total of available units. The database is passed
 * in, so the owner scoping and the mapping are tested without a real database
 * (tests/cart/cart-read.test.mts). Read-only: an expired guest cart reads as
 * empty and nothing is written.
 */
import type { CartOwner } from "@/lib/cart/cart-core"
import { buildCartView, type CartLineSource, type CartView } from "@/lib/cart/cart-view"
import { isCandle, productKindFor } from "@/lib/content/product"

export type CartPageData = CartView & { productIds: string[] }

const EMPTY: CartPageData = { lines: [], itemCount: 0, subtotal: 0, hasIssues: false, productIds: [] }

/** Only the owner's ACTIVE cart — a guest by token hash, a user by id. */
export function cartOwnerWhere(owner: CartOwner) {
  return {
    ...(owner.kind === "user" ? { userId: owner.userId } : { guestTokenHash: owner.tokenHash }),
    status: "ACTIVE" as const,
  }
}

export const cartReadSelect = {
  expiresAt: true,
  items: {
    orderBy: [{ addedAt: "asc" as const }, { id: "asc" as const }],
    select: {
      id: true,
      quantity: true,
      variant: {
        select: {
          id: true,
          name: true,
          price: true,
          status: true,
          inventoryBalance: { select: { onHandQuantity: true, reservedQuantity: true } },
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              status: true,
              categories: {
                where: { category: { isActive: true } },
                select: { category: { select: { slug: true } } },
              },
              images: {
                orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }, { createdAt: "asc" as const }],
                select: { imageUrl: true, altText: true, variantId: true },
              },
            },
          },
        },
      },
    },
  },
}

/** Row shape returned by `cartReadSelect`. */
export type CartReadRow = {
  expiresAt: Date | null
  items: {
    id: string
    quantity: number
    variant: {
      id: string
      name: string
      price: number
      status: string
      inventoryBalance: { onHandQuantity: number; reservedQuantity: number } | null
      product: {
        id: string
        name: string
        slug: string
        status: string
        categories: { category: { slug: string } }[]
        images: { imageUrl: string; altText: string | null; variantId: string | null }[]
      }
    }
  }[]
}

export type CartReadDb = {
  cart: {
    findFirst(args: {
      where: ReturnType<typeof cartOwnerWhere>
      select: typeof cartReadSelect
    }): Promise<CartReadRow | null>
  }
}

export async function readCart(
  db: CartReadDb,
  owner: CartOwner | null,
  maxLineQuantity: number,
  now: Date = new Date()
): Promise<CartPageData> {
  if (!owner) return EMPTY

  const cart = await db.cart.findFirst({ where: cartOwnerWhere(owner), select: cartReadSelect })
  if (!cart || (cart.expiresAt && cart.expiresAt <= now)) return EMPTY

  const sources = cart.items.map((item): CartLineSource => {
    const { variant } = item
    const { product } = variant
    // Prefer an image of the selected size, then the product's own images.
    const image =
      product.images.find((entry) => entry.variantId === variant.id) ??
      product.images.find((entry) => entry.variantId === null) ??
      null
    const balance = variant.inventoryBalance

    return {
      id: item.id,
      quantity: item.quantity,
      variant: {
        id: variant.id,
        name: variant.name,
        price: variant.price,
        active: variant.status === "ACTIVE",
        available: balance ? balance.onHandQuantity - balance.reservedQuantity : null,
      },
      product: {
        name: product.name,
        slug: product.slug,
        active: product.status === "ACTIVE",
        isCandle: isCandle(productKindFor(product.categories.map((entry) => entry.category.slug))),
        image: image ? { src: image.imageUrl, alt: image.altText ?? product.name } : null,
      },
    }
  })

  return {
    ...buildCartView(sources, maxLineQuantity),
    productIds: [...new Set(cart.items.map((item) => item.variant.product.id))],
  }
}
