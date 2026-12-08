import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site-metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  return siteOrigin ? ["/", "/developers", "/accessibility"].map((path) => ({ url: new URL(path, siteOrigin).href })) : [];
}
