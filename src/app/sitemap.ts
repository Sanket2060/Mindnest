import type { MetadataRoute } from "next";
import { posts } from "./blogs/posts";
import { siteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    "/features",
    "/about",
    "/blogs",
    ...posts.map(({ slug }) => `/blogs/${slug}`),
  ];

  return paths.map((path) => ({ url: new URL(path, siteUrl).toString() }));
}
