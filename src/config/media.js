/**
 * Centralized Media Registry for Select Dresses
 * -------------------------------------------------------------
 * Every photo on the storefront is locally bundled in `public/images/`
 * with zero broken external links and zero legacy shop photos.
 *
 * To replace any image with your actual shop photography:
 *   1. Drop your new image into `public/images/hero/`, `public/images/women/`,
 *      or `public/images/kids/`.
 *   2. Update the matching path below (or keep the same filename).
 */

export const MEDIA = {
  hero: {
    westernCampaign: '/images/hero/split-western.png',
    ethnicCampaign: '/images/hero/split-ethnic.png',
    kidsCampaign: '/images/hero/hero-kids.png',
  },
  women: {
    champagneSlip: '/images/women/women-1.png',
    ivoryBlazer: '/images/women/women-2.png',
    noirSlipBlazer: '/images/hero/split-western.png',
    noirSlipDetail: '/images/women/women-noir-detail.jpg',
    sandShirtDress: '/images/women/women-4.png',
    ivoryAnarkali: '/images/hero/split-ethnic.png',
    organzaDupattaSet: '/images/women/women-anarkali-detail.jpg',
  },
  kids: {
    ivoryPleatedDress: '/images/kids/kids-girl.jpg',
    beigeWaistcoatSet: '/images/kids/kids-boy.jpg',
    siblingsCampaign: '/images/hero/hero-kids.png',
  },
}

export const FALLBACK_IMAGE = '/images/hero/split-western.png'
