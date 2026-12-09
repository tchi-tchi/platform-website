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
  // PLACEHOLDER: public contact email
  email: 'hello@unlimora.com',
  // PLACEHOLDER: phone in display format
  phoneDisplay: '+962 7X XXX XXXX',
  // PLACEHOLDER: WhatsApp number in international format, digits only (no +, spaces or dashes)
  whatsapp: '962700000000',
  social: {
    // PLACEHOLDER: social profiles
    linkedin: 'https://www.linkedin.com/company/unlimora',
    instagram: 'https://www.instagram.com/unlimora',
  },
  /**
   * Contact form endpoint (static hosting has no server).
   * Works out of the box with Formspree (https://formspree.io/f/xxxx), Getform, Basin, etc.
   * Leave empty to fall back to opening the visitor's email app with the message pre-filled.
   */
  formEndpoint: '',
  location: {
    team: 'Amman, Jordan',
    registered: 'Ontario, Canada',
  },
} as const;

/** WhatsApp click-to-chat link with an optional pre-filled message. */
export function whatsappLink(message?: string): string {
  const base = `https://wa.me/${site.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
