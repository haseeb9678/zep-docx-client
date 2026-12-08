import type { Metadata } from "next";

function configuredOrigin() {
  const value = process.env.NEXT_PUBLIC_SITE_URL;
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.origin : undefined;
  } catch {
    return undefined;
  }
}

export const siteOrigin = configuredOrigin();
export const siteDescription = "Prepare PDFs, collect electronic signatures, and download completed agreements with an audit certificate.";

export function canonical(path: string): Metadata["alternates"] {
  return siteOrigin ? { canonical: new URL(path, siteOrigin) } : undefined;
}
