import type { NextConfig } from "next";

const config: NextConfig = {
  async redirects() {
    return [{ source: "/", destination: "/juegos/casa-de-empenos", permanent: false }];
  },
};

export default config;
