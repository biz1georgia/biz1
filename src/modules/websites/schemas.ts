import { z } from "zod";
import {
  DRAFT_SUBDOMAIN_SUFFIX,
  RESERVED_SLUGS,
  RESTAURANT_MAX_CHARS,
  SLUG_REGEX,
} from "./constants";

export const websiteSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(SLUG_REGEX, "invalid_slug_format")
  .refine(
    (slug) =>
      !RESERVED_SLUGS.has(slug) && !slug.endsWith(DRAFT_SUBDOMAIN_SUFFIX),
    "reserved_slug"
  );

export const restaurantSpaceSchema = z.object({
  key: z.enum(["exterior", "hall_bar", "kupe", "veranda"]),
  title: z.string().trim().min(1).max(RESTAURANT_MAX_CHARS.spaceTitle),
  description: z
    .string()
    .trim()
    .min(1)
    .max(RESTAURANT_MAX_CHARS.spaceDescription),
});

export const restaurantCategorySchema = z.object({
  id: z.string().trim().min(1).max(32),
  label: z.string().trim().min(1).max(RESTAURANT_MAX_CHARS.categoryLabel),
});

export const restaurantMenuItemSchema = z.object({
  id: z.string().trim().min(1).max(64),
  category: z.string().trim().min(1).max(32),
  name: z.string().trim().min(1).max(RESTAURANT_MAX_CHARS.itemName),
  price: z.number().nonnegative(),
  description: z
    .string()
    .trim()
    .max(RESTAURANT_MAX_CHARS.itemDescription)
    .default(""),
  tags: z
    .array(z.string().trim().min(1).max(RESTAURANT_MAX_CHARS.tag))
    .max(4)
    .default([]),
  highlight: z.boolean().default(false),
});

export const restaurantLocaleContentSchema = z.object({
  brandShort: z.string().trim().min(1).max(RESTAURANT_MAX_CHARS.brandShort),
  name: z.string().trim().min(1).max(RESTAURANT_MAX_CHARS.name),
  badge: z.string().trim().min(1).max(RESTAURANT_MAX_CHARS.badge),
  subtitle: z.string().trim().min(1).max(RESTAURANT_MAX_CHARS.subtitle),
  address: z.string().trim().min(1).max(RESTAURANT_MAX_CHARS.address),
  hours: z.string().trim().min(1).max(RESTAURANT_MAX_CHARS.hours),
  spaces: z.array(restaurantSpaceSchema).length(4),
  categories: z.array(restaurantCategorySchema).min(1),
  menu: z.array(restaurantMenuItemSchema).min(1),
});

export const restaurantContentSchema = z.object({
  shared: z.object({
    currency: z.string().trim().min(1).max(8).default("₾"),
    phones: z.array(z.string().trim().min(4).max(32)).min(1).max(4),
    email: z.email(),
    coordinates: z.object({
      lat: z.number(),
      lng: z.number(),
    }),
    social: z
      .object({
        facebook: z.string().url().optional(),
        instagram: z.string().url().optional(),
      })
      .default({}),
    spaceImages: z.object({
      exterior: z.string().min(1),
      hall_bar: z.string().min(1),
      kupe: z.string().min(1),
      veranda: z.string().min(1),
    }),
  }),
  languages: z.object({
    ka: restaurantLocaleContentSchema,
    en: restaurantLocaleContentSchema,
    ru: restaurantLocaleContentSchema,
  }),
});

export type RestaurantLocaleContent = z.infer<
  typeof restaurantLocaleContentSchema
>;
export type RestaurantContent = z.infer<typeof restaurantContentSchema>;
export type RestaurantMenuItem = z.infer<typeof restaurantMenuItemSchema>;
