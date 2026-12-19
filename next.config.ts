import type { NextConfig } from "next";

const config: NextConfig = {
  ...(process.env.NEXT_PUBLIC_BASE_PATH && {
    output: "export",
    basePath: process.env.NEXT_PUBLIC_BASE_PATH,
    images: { unoptimized: true },
  }),
  devIndicators: false,
  turbopack: { root: process.cwd() },
};

export default config;
