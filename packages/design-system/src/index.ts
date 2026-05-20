export const maharajaTokens = {
  color: {
    foreground: "oklch(0.147 0.004 49.3)",
    background: "oklch(1 0 0)",
    primary: "oklch(0.553 0.195 38.402)",
    primaryForeground: "oklch(0.98 0.016 73.684)",
    accent: "oklch(0.553 0.195 38.402)",
    muted: "oklch(0.96 0.002 17.2)",
    border: "oklch(0.922 0.005 34.3)"
  },
  radius: {
    sm: "calc(0.625rem * 0.6)",
    md: "calc(0.625rem * 0.8)",
    lg: "0.625rem"
  }
} as const;

export type MaharajaTokens = typeof maharajaTokens;
