import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Design system colors using CSS variables
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
          // Bayscom Primary Brand Colors (Burgundy #780E20)
          50: '#fef2f3',
          100: '#fde6e9',
          200: '#fbd0d7',
          300: '#f7aab6',
          400: '#f17a8f',
          500: '#e54d6a',
          600: '#d12d52',
          700: '#af2043',
          800: '#780E20', // Main Bayscom burgundy
          900: '#6b0d1d',
          950: '#3c0410',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
          // Bayscom Secondary Brand Colors (Gold #D6892E)
          50: '#fdf8ed',
          100: '#f9edcf',
          200: '#f3d99b',
          300: '#ecc067',
          400: '#D6892E', // Main Bayscom gold
          500: '#c47a28',
          600: '#a76020',
          700: '#8b481d',
          800: '#733a1e',
          900: '#60311e',
          950: '#37180e',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
          // Bayscom Accent Colors (Dark Green #164E20)
          50: '#f0fdf2',
          100: '#dcfce3',
          200: '#bbf7c8',
          300: '#86efa1',
          400: '#4ade72',
          500: '#22c550',
          600: '#164E20', // Main Bayscom green
          700: '#134419',
          800: '#103615',
          900: '#0d2c12',
          950: '#061909',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        // Bayscom Brand Colors
        bayscom: {
          primary: '#780E20',   // Deep burgundy
          secondary: '#D6892E', // Gold/amber
          accent: '#164E20',    // Dark green
          black: '#1a1a1a',
          gradient: {
            start: '#780E20',
            mid: '#D6892E',
            end: '#164E20',
          },
          dark: '#5a0a18',
          light: '#fef2f3',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      fontFamily: {
        sans: ['Century Gothic', 'CenturyGothic', 'AppleGothic', 'sans-serif'],
      },
      backgroundImage: {
        // Bayscom Brand Gradients
        'bayscom-gradient': 'linear-gradient(45deg, #780E20, #D6892E)',
        'bayscom-gradient-reverse': 'linear-gradient(225deg, #780E20, #D6892E)',
        'bayscom-header': 'linear-gradient(135deg, #780E20, #9a1a30, #D6892E)',
        'bayscom-full': 'linear-gradient(45deg, #780E20, #9a1a30, #D6892E, #164E20)',
        'bayscom-brand': 'linear-gradient(45deg, #780E20, #D6892E)',
        'bayscom-subtle': 'linear-gradient(45deg, #fef2f3, #fdf8ed)',
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
        'card-hover': '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        'bayscom': '0 4px 15px 0 rgba(120, 14, 32, 0.2)',
      },
    },
  },
  plugins: [],
}
export default config
