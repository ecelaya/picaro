import type { NextConfig } from "next";

const config: NextConfig = {
  async redirects() {
    return [
      {
        // El enlace antiguo está publicado: debe seguir llevando a «Por un euro».
        // «?ver=portada» es la vuelta desde los juegos, que sí enseña la portada.
        source: "/",
        has: [{ type: "host", value: "por-un-euro.vercel.app" }],
        missing: [{ type: "query", key: "ver", value: "portada" }],
        destination: "/juegos/casa-de-empenos",
        permanent: false,
      },
    ];
  },
};

export default config;
