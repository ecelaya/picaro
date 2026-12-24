import type { NextConfig } from "next";

const config: NextConfig = {
  async redirects() {
    return [
      {
        // El enlace antiguo está publicado: debe seguir llevando a «Por un euro».
        source: "/",
        has: [{ type: "host", value: "por-un-euro.vercel.app" }],
        destination: "/juegos/casa-de-empenos",
        permanent: false,
      },
    ];
  },
};

export default config;
