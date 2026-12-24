import type { Metadata } from "next";

export const SITE_URL = "https://picaro.ecelaya.com";

/** Título, descripción y tarjeta al compartir. La imagen sale del `opengraph-image.png` de cada carpeta. */
export const pageMetadata = (title: string, description: string, path: string): Metadata => ({
  title,
  description,
  openGraph: { title, description, url: path, siteName: "Pícaro", locale: "es_ES", type: "website" },
  twitter: { card: "summary_large_image", title, description },
});
