import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Plain <img> keeps the markup identical to the original site's CSS (object-fit, sizing).
    rules: { "@next/next/no-img-element": "off" },
  },
  {
    // These two React-19 rules flag the deliberate "read the clock / localStorage after mount" pattern we use to avoid
    // server/client mismatches, and a Date.now() inside an event handler. Reviewed: all intentional, not bugs.
    rules: { "react-hooks/set-state-in-effect": "off", "react-hooks/purity": "off" },
  },
  {
    files: ["tests/**"],
    rules: { "@typescript-eslint/no-unused-expressions": "off" },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "legacy/**", "scripts/**"]),
]);

export default eslintConfig;
