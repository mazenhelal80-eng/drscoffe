/**
 * DR'S COFFEE — DESIGN TOKENS (TypeScript Interface & Constants)
 * lib/design-tokens.ts
 *
 * Strongly typed design token system for DR's Coffee Next.js application.
 * Mirrors the canonical values in styles/tokens.css and brand-system/DESIGN_TOKENS.md.
 */

export const brandPalette = {
  // Official Approved Palette (Rich & Saturated)
  deepEspresso: '#2D1D13',
  coffeeBrown: '#765333',
  warmCaramel: '#A87545',
  caramel: '#A87545',
  mutedGold: '#B99A79',
  warmGold: '#B99A79',
  sand: '#D8C1A7',
  warmCream: '#F5E8DA',
  cream: '#F5E8DA',
  ivory: '#FAF6F0',
  softIvory: '#FAF6F0',

  // Compatibility Aliases
  darkEspresso: '#2D1D13',
  latte: '#A87545',
  warmBeige: '#F5E8DA',
  softCream: '#FAF6F0',
  roastedBrown: '#594536',
} as const;

export const semanticColors = {
  // Backgrounds & Surfaces
  bgPrimary: 'var(--color-bg-primary, #FAF6F0)',
  bgSecondary: 'var(--color-bg-secondary, #F5E8DA)',
  bgHero: 'var(--color-bg-hero, #F5E8DA)',
  surface: 'var(--color-surface, #FAF6F0)',
  surfaceRaised: 'var(--color-surface-raised, #FFFFFF)',
  surfaceDark: 'var(--color-surface-dark, #2D1D13)',

  // Text
  textPrimary: 'var(--color-text-primary, #2D1D13)',
  textSecondary: 'var(--color-text-secondary, #594536)',
  textMuted: 'var(--color-text-muted, #765333)',
  textLight: 'var(--color-text-light, #FAF6F0)',
  textSand: 'var(--color-text-sand, #D8C1A7)',
  textInverse: 'var(--color-text-inverse, #FAF6F0)',

  // Navbar
  navBg: '#2D1D13',
  navText: '#FAF6F0',
  navHover: '#D8C1A7',
  navActive: '#D8C1A7',

  // Brand Roles
  brandPrimary: 'var(--color-brand-primary, #765333)',
  brandSecondary: 'var(--color-brand-secondary, #B99A79)',
  brandEspresso: 'var(--color-brand-espresso, #2D1D13)',
  brandDark: 'var(--color-brand-dark, #594536)',
  brandCream: 'var(--color-brand-cream, #F5E8DA)',

  // Borders
  borderDefault: 'var(--color-border-default, #D8C1A7)',
  borderSubtle: 'var(--color-border-subtle, #E8D7C3)',
  borderStrong: 'var(--color-border-strong, #B99A79)',
  borderDark: 'var(--color-border-dark, rgba(216, 193, 167, 0.25))',

  // Buttons & Interactive
  btnPrimaryBg: 'var(--color-btn-primary-bg, #765333)',
  btnPrimaryText: 'var(--color-btn-primary-text, #FAF6F0)',
  btnPrimaryHover: 'var(--color-btn-primary-hover, #594536)',
  btnPrimaryPressed: 'var(--color-btn-primary-pressed, #2D1D13)',
  btnSecondaryBg: 'var(--color-btn-secondary-bg, #FAF6F0)',
  btnSecondaryBorder: 'var(--color-btn-secondary-border, #765333)',
  btnSecondaryText: 'var(--color-btn-secondary-text, #2D1D13)',

  // States & Feedback
  hoverOverlay: 'var(--color-hover-overlay, rgba(118, 83, 51, 0.06))',
  focusRing: 'var(--color-focus-ring, #765333)',
  disabledBg: 'var(--color-disabled-bg, #D8C1A7)',
  disabledText: 'var(--color-disabled-text, #B99A79)',

  success: 'var(--color-success, #4A7C59)',
  successBg: 'var(--color-success-bg, #EAF3EC)',
  error: 'var(--color-error, #8B2E2E)',
  errorBg: 'var(--color-error-bg, #F5EAEA)',
  warning: 'var(--color-warning, #8B6914)',
  warningBg: 'var(--color-warning-bg, #F5F0E0)',
  info: 'var(--color-info, #4A6480)',
  infoBg: 'var(--color-info-bg, #EAF0F5)',
} as const;

export const typography = {
  families: {
    arabic: "var(--font-arabic, 'IBM Plex Sans Arabic', 'Noto Sans Arabic', 'Segoe UI', sans-serif)",
    editorial: "var(--font-editorial, 'Cormorant Garamond', 'Georgia', 'Times New Roman', serif)",
    system: "var(--font-system, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif)",
  },
  weights: {
    light: 300,
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
  sizes: {
    heroXl: 'var(--text-hero-xl, 4rem)',
    hero: 'var(--text-hero, 3.25rem)',
    heroSm: 'var(--text-hero-sm, 3rem)',
    h1: 'var(--text-h1, 2.625rem)',
    h2: 'var(--text-h2, 2.25rem)',
    h3: 'var(--text-h3, 1.75rem)',
    h4: 'var(--text-h4, 1.5rem)',
    h5: 'var(--text-h5, 1.25rem)',
    bodyLg: 'var(--text-body-lg, 1.125rem)',
    body: 'var(--text-body, 1rem)',
    bodySm: 'var(--text-body-sm, 0.9375rem)',
    label: 'var(--text-label, 0.875rem)',
    caption: 'var(--text-caption, 0.75rem)',
  },
  leading: {
    tight: 1.1,
    snug: 1.2,
    heading: 1.3,
    relaxed: 1.5,
    body: 1.7,
    loose: 1.85,
  },
  tracking: {
    tight: '-0.02em',
    snug: '-0.01em',
    normal: '0',
    nav: '0.02em',
    button: '0.03em',
    label: '0.08em',
  },
} as const;

export const spacing = {
  0: '0px',
  1: '0.25rem', // 4px
  2: '0.5rem',  // 8px
  3: '0.75rem', // 12px
  4: '1rem',    // 16px
  5: '1.25rem', // 20px
  6: '1.5rem',  // 24px
  8: '2rem',    // 32px
  10: '2.5rem', // 40px
  12: '3rem',   // 48px
  16: '4rem',   // 64px
  20: '5rem',   // 80px
  24: '6rem',   // 96px
  32: '8rem',   // 128px
} as const;

export const borderRadius = {
  none: '0px',
  xs: '4px',
  sm: '6px',
  md: '10px',
  lg: '14px',
  xl: '20px',
  full: '9999px',
} as const;

export const shadows = {
  xs: '0 1px 3px rgba(45, 29, 19, 0.06)',
  sm: '0 2px 8px rgba(45, 29, 19, 0.08)',
  md: '0 4px 16px rgba(45, 29, 19, 0.10)',
  lg: '0 8px 32px rgba(45, 29, 19, 0.12)',
  xl: '0 16px 48px rgba(45, 29, 19, 0.14)',
} as const;

export const containers = {
  sm: '768px',
  md: '1024px',
  lg: '1140px',
  xl: '1280px',
  '2xl': '1440px',
} as const;

export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1440px',
} as const;

export const transitions = {
  durations: {
    fast: '150ms',
    normal: '200ms',
    slow: '300ms',
    slower: '500ms',
    menu: '300ms',
  },
  easings: {
    default: 'ease',
    inOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    out: 'cubic-bezier(0, 0, 0.2, 1)',
  },
} as const;
