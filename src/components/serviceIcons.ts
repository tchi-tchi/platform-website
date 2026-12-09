/** Icon per service id (ids live in the translation files under serviceList). */
export const serviceIcons = {
  websites: 'globe',
  ecommerce: 'bag',
  apps: 'phone',
  care: 'shield',
} as const;

export const processIcons = ['search', 'pen', 'code', 'rocket', 'lifebuoy'] as const;

export const whyIcons = ['tag', 'languages', 'zap', 'key', 'users', 'lifebuoy'] as const;

export function serviceIcon(id: string) {
  return serviceIcons[id as keyof typeof serviceIcons] ?? 'sparkle';
}
