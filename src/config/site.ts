/**
 * Site-wide settings and contact placeholders.
 * ---------------------------------------------------------------
 * TODO (to confirm): replace every value marked PLACEHOLDER before launch.
 * The domain must also be set in astro.config.mjs (`site`).
 */
export const site = {
  name: 'Unlimora',
  // PLACEHOLDER: final production domain (no trailing slash)
  url: 'https://www.unlimora.com',
  email: 'info@unlimora.com',
  phoneDisplay: '+962 77 691 5539',
  // WhatsApp number in international format, digits only (no +, spaces or dashes)
  whatsapp: '962776915539',
  social: {
    linkedin: 'https://www.linkedin.com/company/unlimora',
    instagram: 'https://www.instagram.com/unlimora_tech/',
  },
  /**
   * Contact form endpoint (static hosting has no server).
   * Works out of the box with Formspree (https://formspree.io/f/xxxx), Getform, Basin, etc.
   * Leave empty to fall back to opening the visitor's email app with the message pre-filled.
   */
  formEndpoint: '',
  location: {
    team: 'Amman, Jordan',
  },
  /**
   * Visitor analytics. Leave an ID empty to switch that tool off.
   * Tracking only runs on the live domain (`url` above), and only after the visitor
   * accepts the cookie banner. Setup steps: README → "Analytics".
   */
  analytics: {
    // Google Analytics 4 → Admin → Data streams → Web → Measurement ID (looks like G-XXXXXXXXXX)
    ga4: '',
    // Microsoft Clarity → Settings → Overview → Project ID (about 10 letters and numbers)
    clarity: '',
    // Google Search Console "HTML tag" verification code: only the content="..." value.
    // Not needed if you verify with a DNS record in Cloudflare.
    googleSiteVerification: '',
  },
} as const;

/** WhatsApp click-to-chat link with an optional pre-filled message. */
export function whatsappLink(message?: string): string {
  const base = `https://wa.me/${site.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
