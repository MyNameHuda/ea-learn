import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXTAUTH_URL || "https://ea-learn.vercel.app").replace(
    /\/+$/,
    "",
  );
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login", "/signup", "/privasi", "/syarat"],
        // Keep private parent workspace, API endpoints, and anonymous child
        // share links out of search engine indexes.
        disallow: ["/dashboard", "/hasil", "/profile", "/quiz", "/play", "/api", "/onboarding"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
