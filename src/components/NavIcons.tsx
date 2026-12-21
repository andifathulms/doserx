import { NavIcon as NavIconName } from '../routes'

/**
 * Navigation icons, drawn on the v3 icon grid: 24px, 1.75px stroke, round
 * caps. The icon set has no capsule, mortar or drip glyph — and a generic
 * "home" or "grid" would say nothing about a clinical task. Always paired
 * with a text label; never the only carrier of meaning.
 */
export type ShellIconName = NavIconName | 'info'

export function NavIcon({ name, size = 24 }: { name: ShellIconName; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }
  switch (name) {
    case 'obat':
      return (
        <svg {...common}>
          <rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)" />
          <path d="m8.6 8.6 6.8 6.8" />
        </svg>
      )
    case 'darurat':
      return (
        <svg {...common}>
          <path d="M3 12.5h3.8l2.2-5 3.6 10 2.6-5.4H21" />
        </svg>
      )
    case 'puyer':
      return (
        <svg {...common}>
          <path d="M4 11h16a8 8 0 0 1-16 0z" />
          <path d="m14 11 5-7" />
          <path d="M9 21h6" />
        </svg>
      )
    case 'cairan':
      return (
        <svg {...common}>
          <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />
        </svg>
      )
    case 'riwayat':
      return (
        <svg {...common}>
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
          <path d="M12 7v5l3 2" />
        </svg>
      )
    case 'info':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8h.01" />
        </svg>
      )
  }
}
