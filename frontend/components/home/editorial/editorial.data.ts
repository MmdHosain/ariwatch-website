import type { EditorialBrandKey } from "../../../services/store-settings";

export interface EditorialSlideMedia {
  photos: [string, string, string];
  video: string;
}

export const EDITORIAL_MEDIA: Record<EditorialBrandKey, EditorialSlideMedia> = {
  cartier: {
    photos: [
      "/resourses/editorial-cartier-1.jpg",
      "/resourses/editorial-cartier-2.jpg",
      "/resourses/editorial-cartier-3.jpg",
    ],
    video: "/resourses/ariwatch-editorial.mp4",
  },
  rolex: {
    photos: [
      "/resourses/photo-1547996160-81dfa63595aa.jpg",
      "/resourses/editorial-rolex-2.jpg",
      "/resourses/editorial-rolex-3.jpg",
    ],
    video: "/resourses/ariwatch-hero-2.mp4",
  },
  omega: {
    photos: [
      "/resourses/photo-1523170335258-f5ed11844a49.jpg",
      "/resourses/editorial-omega-2.jpg",
      "/resourses/editorial-omega-3.jpg",
    ],
    video: "/resourses/ariwatch-hero-1.mp4",
  },
  patek: {
    photos: [
      "/resourses/editorial-patek-1.jpg",
      "/resourses/editorial-patek-2.jpg",
      "/resourses/editorial-patek-3.jpg",
    ],
    video: "/resourses/editorial-patek.mp4",
  },
  swatch: {
    photos: [
      "/resourses/editorial-swatch-1.jpg",
      "/resourses/editorial-swatch-2.jpg",
      "/resourses/editorial-swatch-3.jpg",
    ],
    video: "/resourses/editorial-swatch.mp4",
  },
};

export const EDITORIAL_IMAGES = (
  ["cartier", "rolex", "omega", "patek", "swatch"] as const
).map((brand) => EDITORIAL_MEDIA[brand].photos);
