import type { MetadataRoute } from "next";

/**
 * Cegah mesin pencari (Google/Bing) mengindeks lingkungan demo akademis SiRiset
 * demi melindungi privasi data sivitas akademika.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      disallow: "/",
    },
  };
}
