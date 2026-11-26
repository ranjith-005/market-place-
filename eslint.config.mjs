import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextVitals,
  ...nextTs,
  { ignores: ["node_modules/**", ".next/**", "out/**", "build/**", "next-env.d.ts", "supabase/**", "public/**", ".taste-skill/**"] },
  // the taste-skill kit needs its own <script> and font <link> tags in the marketing layout
  { files: ["src/app/(site)/layout.tsx"], rules: { "@next/next/no-sync-scripts": "off", "@next/next/no-page-custom-font": "off" } },
];

export default eslintConfig;
