/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'light',
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        // Noto Nastaliq Urdu is very tall. Tailwind's default text-* sizes force a
        // tight line-height (text-5xl+ = 1), which overrides leading-* classes at
        // responsive breakpoints and makes Urdu lines overlap. Small sizes get a
        // Nastaliq-friendly line-height; large sizes set none, so headings keep
        // their own leading-* / base h1-h6 line-height at every breakpoint.
        fontSize: {
            xs: ['0.75rem', { lineHeight: '1.9' }],
            sm: ['0.875rem', { lineHeight: '1.9' }],
            base: ['1rem', { lineHeight: '2' }],
            lg: ['1.125rem', { lineHeight: '2' }],
            xl: ['1.25rem', { lineHeight: '2' }],
            '2xl': '1.5rem',
            '3xl': '1.875rem',
            '4xl': '2.25rem',
            '5xl': '3rem',
            '6xl': '3.75rem',
            '7xl': '4.5rem',
            '8xl': '6rem',
            '9xl': '8rem',
        },
        extend: {
            colors: {
                primary: "#AA792D",
                accent: "#AA792D",
                secondary: "#2B2523",
            },
            fontFamily: {
                serif: ['"Noto Nastaliq Urdu"', 'serif'],
                sans: ['"Noto Nastaliq Urdu"', 'sans-serif'],
            },
        },
    },
    plugins: [],
}
