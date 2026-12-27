// Tailwind: the only styles of the app (design system in src/ui, screens in the feature folders of src)
// - important: '#am' (id on <html>): the utilities win over the CSS of the third party libraries
// Tokens: see src/ui/styles.css (CSS variables)

const token = (name) => `rgb(var(--am-${name}) / <alpha-value>)`;

export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  important: "#am",
  darkMode: "class", // "dark" class on <html>, see src/ui/theme.js
  theme: {
    extend: {
      colors: {
        background: token("background"),
        foreground: token("foreground"),
        sidebar: token("sidebar"),
        fill: token("fill"),
        hover: token("hover"),
        active: token("active"),
        border: token("border"),
        "border-strong": token("border-strong"),
        muted: token("muted"),
        subtle: token("subtle"),
        secondary: token("secondary"),
        disabled: token("disabled"),
        primary: {
          DEFAULT: token("primary"),
          hover: token("primary-hover"),
          soft: token("primary-soft"),
          chart: token("primary-chart"),
          avatar: token("primary-avatar"),
          foreground: token("primary-foreground"),
        },
        success: token("success"),
        warning: token("warning"),
        danger: {
          DEFAULT: token("danger"),
          text: token("danger-text"),
          border: token("danger-border"),
        },
        overlay: token("overlay"),
        inverse: {
          DEFAULT: token("inverse"),
          foreground: token("inverse-foreground"),
        },
      },
      fontFamily: {
        sans: ['"Inter Variable"', "Inter", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      fontSize: {
        "2xs": ["11px", "16px"],
        xs: ["12px", "16px"],
        sm: ["13px", "20px"],
        base: ["13px", "20px"],
        md: ["14px", "20px"],
        lg: ["16px", "24px"],
        xl: ["20px", "28px"],
        "2xl": ["24px", "32px"],
      },
      borderRadius: {
        sm: "4px",
        DEFAULT: "6px",
        md: "6px",
        lg: "8px",
        xl: "12px",
      },
      boxShadow: {
        popover: "var(--am-shadow-popover)",
        dialog: "var(--am-shadow-dialog)",
        bar: "var(--am-shadow-bar)",
        segment: "var(--am-shadow-segment)",
      },
      keyframes: {
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        // Individual "translate" / "scale" properties: they add up with the "transform" of the element
        // (a "transform" here would replace the centering of the dialogs while the animation runs)
        "pop-in": {
          from: { opacity: "0", translate: "0 -4px", scale: "0.98" },
          to: { opacity: "1", translate: "0 0", scale: "1" },
        },
      },
      animation: {
        "fade-in": "fade-in 120ms ease-out",
        "pop-in": "pop-in 120ms ease-out",
      },
    },
  },
  plugins: [],
};
