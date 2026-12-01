import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

/**
 * Architecture boundaries (see docs/architecture.md):
 *   src/shared   – used by both sides; imports nothing from frontend, backend or app.
 *   src/frontend – components; may call the backend only through server actions.
 *   src/backend  – server-only code; never imports frontend or app.
 *   src/app      – Next.js routes; the composition layer, may import all three.
 */
const restrict = (patterns, paths = []) => ({
  "no-restricted-imports": ["error", { patterns, paths }],
});
const serverOnly = { name: "server-only", message: "Server-only code belongs in src/backend." };

const config = [
  { ignores: [".next/**", ".next-*/**", "node_modules/**", "next-env.d.ts", "storage/**"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    files: ["src/shared/**/*.{ts,tsx}"],
    rules: restrict(
      [
        {
          group: ["@/frontend/**", "@/backend/**", "@/app/**", "**/frontend/**", "**/backend/**"],
          message: "src/shared must not depend on frontend, backend or app code: move the shared part into src/shared.",
        },
      ],
      [serverOnly],
    ),
  },
  {
    files: ["src/frontend/**/*.{ts,tsx}"],
    rules: restrict(
      [
        {
          group: ["@/backend/*", "!@/backend/actions", "**/backend/*", "!**/backend/actions"],
          message: "The frontend reaches the backend only through server actions in src/backend/actions.",
        },
        { group: ["@/app/**"], message: "Components must not import route files." },
      ],
      [serverOnly],
    ),
  },
  {
    files: ["src/backend/**/*.{ts,tsx}"],
    rules: restrict([
      { group: ["@/frontend/**", "@/app/**", "**/frontend/**"], message: "The backend must not import frontend or route code." },
    ]),
  },
];

export default config;
