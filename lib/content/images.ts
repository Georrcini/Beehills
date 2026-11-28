/**
 * Registry of static storefront imagery.
 *
 * All files were extracted from the Figma PDF references (design/reference) and
 * are TEMPORARY reference assets. To replace one, overwrite the file in /public
 * (keeping the name) or change its `src`/dimensions here — components must
 * reference images through this registry, never by hard-coded path.
 *
 * Product photography shown on product cards comes from the database
 * (ProductImage) from Stage 3 onwards; the `products` entries here are used only
 * where the design shows static editorial imagery.
 */

export type StaticImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

const img = (src: string, alt: string, width: number, height: number): StaticImage => ({
  src,
  alt,
  width,
  height,
});

export const images = {
  general: {
    hivesMeadow: img("/images/general/hives-wildflower-meadow.jpg", "A wooden beehive in a meadow of wildflowers with bees in flight", 1675, 939),
    honeycombCloseup: img("/images/general/honeycomb-bees-closeup.jpg", "Bees on raw golden honeycomb", 1536, 864),
    hotDipCopperPot: img("/images/general/hot-dip-copper-pot.jpg", "A pillar candle being hot-dipped into molten beeswax in a copper pot", 1448, 1086),
  },
  products: {
    pillar2x3GreenTube: img("/images/products/pillar-2x3-green-tube-stone.jpg", "Beeswax pillar candle beside its forest-green gift tube", 960, 1280),
    pillar2x6TallLit: img("/images/products/pillar-2x6-tall-lit.jpg", "Tall lit beeswax pillar candle on a wooden table", 960, 1280),
    pillar25x3HoneycombPlate: img("/images/products/pillar-2-5x3-honeycomb-plate.jpg", "Wide beeswax pillar candle on a plate with honeycomb and dried flowers", 960, 1280),
    giftTubeHoneycombTop: img("/images/products/gift-tube-honeycomb-top.jpg", "Beeswax candle in a cream gift tube tied with twine", 960, 1280),
    pillarGreenTubeLinen: img("/images/products/pillar-green-tube-linen.jpg", "Beeswax pillar candle beside an open forest-green tube", 960, 1280),
    pillarLitLivingRoom: img("/images/products/pillar-lit-living-room-plate.jpg", "Lit beeswax pillar candle on a plate in a living room", 1024, 1024),
    teaLightsInTins: img("/images/products/tea-lights-in-tins.jpg", "Lit beeswax tea lights in metal tins", 960, 1280),
    tapersBrassHolders: img("/images/products/tapers-brass-holders.jpg", "Two lit beeswax tapers in brass holders", 960, 1280),
    pillarsLivingRoom: img("/images/products/pillars-lit-living-room.jpg", "Two lit beeswax pillar candles on a living-room table", 1024, 1280),
    giftTubeCreamRibbon: img("/images/products/gift-tube-cream-ribbon.jpg", "Cream gift tube with a forest-green lid, twine and a tag", 960, 1280),
  },
  homepage: {
    hiveToHomeRendering: img("/images/homepage/hive-to-home-rendering.jpg", "Raw beeswax being rendered and filtered", 1024, 1024),
    hiveToHomePouring: img("/images/homepage/hive-to-home-pouring.jpg", "Molten beeswax being poured by hand into a mould", 1024, 1024),
    hiveToHomeBeekeeperFrame: img("/images/homepage/hive-to-home-beekeeper-frame.jpg", "A beekeeper lifting a honeycomb frame from a hive", 1024, 1024),
    hiveToHomeCuredShelves: img("/images/homepage/hive-to-home-cured-shelves.jpg", "Finished beeswax candles curing on workshop shelves", 1024, 1024),
    whyBeeswaxHoneycomb: img("/images/homepage/why-beeswax-honeycomb.jpg", "Bees working on golden honeycomb", 1536, 864),
    giftSetBox: img("/images/homepage/gift-set-box.jpg", "A gift box with a pillar candle, tapers, tea lights and a gift tube", 1024, 1024),
    instagramHivesMistyHills: img("/images/homepage/instagram-hives-misty-hills.jpg", "Beehives on a hillside above misty valleys", 1792, 768),
    storyFilmBeekeeper: img("/images/homepage/story-film-beekeeper.jpg", "A beekeeper standing beside his hives in the hills", 1024, 1536),
    storyFilmCandleMaker: img("/images/homepage/story-film-candle-maker.jpg", "A candle maker holding a beeswax candle in the workshop", 1024, 1536),
    storyFilmFounder: img("/images/homepage/story-film-founder.jpg", "The BeeHills founder holding a gift tube in the hills", 1024, 1536),
  },
  process: {
    hero: img("/images/process/process-hero-misty-hills.jpg", "Forested hills of the Western Ghats in morning mist", 1679, 937),
    step01: img("/images/process/step-01-beekeeper-frame.jpg", "A beekeeper holding a honeycomb frame", 1448, 1086),
    step02: img("/images/process/step-02-filtering-cotton.jpg", "Melted beeswax being filtered through cotton cloth", 1448, 1086),
    step03: img("/images/process/step-03-coconut-oil.jpg", "Cold-pressed coconut oil being poured into melted beeswax", 1448, 1086),
    step04: img("/images/process/step-04-pouring-moulds.jpg", "Beeswax being poured by hand into candle moulds", 1448, 1086),
    step05: img("/images/process/step-05-hot-dipping.jpg", "A candle being hot-dipped into molten wax", 1448, 1086),
    step06: img("/images/process/step-06-packed-tubes-shelf.jpg", "Finished candles and forest-green gift tubes on a shelf", 1448, 1086),
  },
  story: {
    hero: img("/images/story/story-hero-candles-gift.jpg", "Lit beeswax pillar candles beside a wrapped gift", 1605, 980),
    founderPortrait: img("/images/story/founder-portrait-hills.jpg", "Portrait of the BeeHills founder in the hills", 1038, 1515),
  },
} as const;

/** Brand marks and vector illustrations (SVG — served unoptimised by next/image). */
export const brandAssets = {
  markForest: img("/brand/logo/beehills-mark-forest.svg", "BeeHills", 39.94, 39.31),
  markCream: img("/brand/logo/beehills-mark-cream.svg", "BeeHills", 53.92, 53.07),
} as const;

export const illustrations = {
  hills404: img("/illustrations/mountains/hills-404.svg", "", 1360, 216),
  hillsHomePanel: img("/illustrations/mountains/hills-home-panel.svg", "", 1360, 340),
  hillsComingSoonCard: img("/illustrations/mountains/hills-coming-soon-card.svg", "", 440, 133),
  hillsContactMap: img("/illustrations/mountains/hills-contact-map.svg", "", 460, 340),
  footerWildflowers: img("/illustrations/flowers/footer-wildflowers.svg", "", 150, 174),
  cloudsHomePanel: img("/illustrations/decorative/clouds-home-panel.svg", "", 573, 251),
  mapPin: img("/illustrations/decorative/map-pin.svg", "", 60, 82),
} as const;
