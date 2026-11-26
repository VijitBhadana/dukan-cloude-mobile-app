// Mirrors frontend/tailwind.config.ts so the same class names (bg-surface, text-ink-muted,
// bg-brand, rounded-xl, shadow-card...) give the same look as the website. The colour
// values are CSS variables set by src/lib/theme/theme-provider.tsx (light / dark / admin
// brand colour), exactly like the website's globals.css.

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  // No `darkMode: 'class'`: the default follows the phone's light/dark setting, like the
  // website's "system" theme. (With 'class', NativeWind ignores the system setting.)
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--bg) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        'surface-hover': 'rgb(var(--surface-hover) / <alpha-value>)',
        border: 'rgb(var(--border) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        'ink-muted': 'rgb(var(--ink-muted) / <alpha-value>)',
        brand: {
          DEFAULT: 'rgb(var(--brand) / <alpha-value>)',
          soft: 'rgb(var(--brand-soft) / <alpha-value>)',
          ink: 'rgb(var(--brand-ink) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'rgb(var(--accent) / <alpha-value>)',
          soft: 'rgb(var(--accent-soft) / <alpha-value>)',
        },
      },
      // React Native needs one font file per weight, so each weight is its own family.
      // Website: Inter for body text, Manrope for headings (font-display).
      fontFamily: {
        body: ['Inter_400Regular'],
        'body-medium': ['Inter_500Medium'],
        'body-semibold': ['Inter_600SemiBold'],
        'body-bold': ['Inter_700Bold'],
        'display-semibold': ['Manrope_600SemiBold'],
        display: ['Manrope_700Bold'],
        'display-extrabold': ['Manrope_800ExtraBold'],
      },
      borderRadius: {
        xl: '14.4px', // 0.9rem
        '2xl': '20px', // 1.25rem
      },
    },
  },
  plugins: [],
};
