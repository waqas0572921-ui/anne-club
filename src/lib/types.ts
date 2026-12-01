export type Movie = {
  id: string; title: string; description: string; categoryId: string;
  posterUrl: string; playbackId?: string; status: "draft" | "published";
  type: "movie" | "episode"; createdAt?: unknown;
};
export type Category = { id: string; name: string; slug: string; order: number };
export type SiteSettings = {
  siteName: string; tagline: string; accent: string; background: string;
  textColor: string; heroTitle: string; heroSubtitle: string;
};
