import reactHooks from "eslint-plugin-react-hooks";
import { baseConfig } from "./base.js";

/**
 * Flat config for library packages. Adds React Hooks correctness rules so
 * design-system components are checked too — they aren't covered by the
 * Next.js config in apps.
 *
 * The strict React-19 hook rules (set-state-in-effect / -in-render,
 * immutability, purity, refs) ship as warnings here to match the Next config
 * and keep this round of cleanup feasible.
 */
export const packageConfig = [
  ...baseConfig,
  {
    plugins: {
      "react-hooks": reactHooks,
    },
    rules: {
      "react-hooks/rules-of-hooks": "warn",
      "react-hooks/exhaustive-deps": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/set-state-in-render": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/refs": "warn",
    },
  },
];

export default packageConfig;
