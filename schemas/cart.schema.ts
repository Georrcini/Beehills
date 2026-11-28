import { z } from "zod";

import { cartConfig } from "@/lib/cart/config";

const quantity = z
  .number()
  .int("Quantity must be a whole number")
  .min(1, "Quantity must be at least 1")
  .max(cartConfig.maxLineQuantity, `You can add up to ${cartConfig.maxLineQuantity} at a time`);

export const addToCartSchema = z.object({
  variantId: z.string().trim().min(1, "Choose a size").max(64, "Invalid product option"),
  quantity,
});

export type AddToCartInput = z.infer<typeof addToCartSchema>;

/** A cart line is addressed by its CartItem id; ownership is checked on the server. */
const cartItemId = z.string().trim().min(1, "Invalid cart line").max(64, "Invalid cart line");

export const updateCartItemSchema = z.object({ itemId: cartItemId, quantity });

export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;

export const removeCartItemSchema = z.object({ itemId: cartItemId });

export type RemoveCartItemInput = z.infer<typeof removeCartItemSchema>;
