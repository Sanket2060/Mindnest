import type { Metadata } from "next";

export const siteUrl = "https://www.mindnest.me";

type PublicMetadata = {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
};

export function publicMetadata({
  title,
  description,
  path,
  type = "website",
}: PublicMetadata): Metadata {
  const url = new URL(path, siteUrl).toString();

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type,
      title,
      description,
      url,
      siteName: "Mindnest",
      images: [
        {
          url: `${siteUrl}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: "Mindnest — A place for your thoughts",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${siteUrl}/opengraph-image`],
    },
  };
}
