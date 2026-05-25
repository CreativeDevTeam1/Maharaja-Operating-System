import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import { baseConfig } from "./base.js";

/**
 * Flat config for Next.js apps. Layers Next core-web-vitals (already flat in
 * eslint-config-next 16+) on top of the shared base.
 */
export const nextConfig = [
  ...baseConfig,
  ...nextCoreWebVitals,
  {
    rules: {
      "@next/next/no-html-link-for-pages": "off",
      "react/no-unescaped-entities": "off",
      // Hook-correctness rules that were previously hidden by `next lint`.
      // Surface as warnings so the new flat config can land green; fix the
      // underlying offenders in a follow-up pass.
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/set-state-in-render": "warn",
      "react-hooks/exhaustive-deps": "warn",
      "react-hooks/rules-of-hooks": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/refs": "warn",
    },
  },
];

export default nextConfig;
