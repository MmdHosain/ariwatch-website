import type { EditorialBrandKey } from "../../../services/store-settings";

export interface EditorialPhotoItem {
  src: string;
  objectPosition?: string;
  fit?: "cover" | "contain";
  bg?: string;
  captionEn?: string;
  captionFa?: string;
}

export interface EditorialSlideMedia {
  photos: [EditorialPhotoItem, EditorialPhotoItem, EditorialPhotoItem];
  video: string;
}

export const EDITORIAL_MEDIA: Record<EditorialBrandKey, EditorialSlideMedia> = {
  cartier: {
    photos: [
      {
        src: "/resourses/editorial-cartier-1.jpg",
        objectPosition: "50% 80%",
      },
      {
        src: "/resourses/editorial-cartier-2.jpg",
        objectPosition: "45% 68%",
      },
      {
        src: "/resourses/editorial-cartier-3.jpg",
        objectPosition: "50% 50%",
      },
    ],
    video: "/resourses/ariwatch-editorial.mp4",
  },
  rolex: {
    photos: [
      {
        src: "/resourses/editorial-rolex-2.jpg",
        objectPosition: "72% 50%",
      },
      {
        src: "/resourses/photo-1547996160-81dfa63595aa.jpg",
        objectPosition: "50% 52%",
      },
      {
        src: "/resourses/editorial-rolex-3.jpg",
        objectPosition: "72% 50%",
      },
    ],
    video: "/resourses/ariwatch-hero-2.mp4",
  },
  omega: {
    photos: [
      {
        src: "/resourses/photo-1523170335258-f5ed11844a49.jpg",
        objectPosition: "55% 50%",
      },
      {
        src: "/resourses/editorial-omega-2.jpg",
        objectPosition: "50% 50%",
      },
      {
        src: "/resourses/editorial-omega-3.jpg",
        objectPosition: "50% 50%",
      },
    ],
    video: "/resourses/ariwatch-hero-1.mp4",
  },
  patek: {
    photos: [
      {
        src: "/resourses/hero-nautilus.png",
        fit: "contain",
        bg: "#f5f3ee",
        objectPosition: "50% 50%",
      },
      {
        src: "/resourses/editorial-patek-2.jpg",
        objectPosition: "32% 48%",
      },
      {
        src: "/resourses/editorial-patek-3.jpg",
        objectPosition: "50% 52%",
      },
    ],
    video: "/resourses/editorial-patek.mp4",
  },
  swatch: {
    photos: [
      {
        src: "/resourses/editorial-swatch-1.jpg",
        objectPosition: "50% 50%",
      },
      {
        src: "/resourses/editorial-swatch-2.jpg",
        objectPosition: "50% 48%",
      },
      {
        src: "/resourses/editorial-swatch-3.jpg",
        objectPosition: "50% 48%",
      },
    ],
    video: "/resourses/editorial-swatch.mp4",
  },
};

export const EDITORIAL_IMAGES = (
  ["cartier", "rolex", "omega", "patek", "swatch"] as const
).map((brand) => EDITORIAL_MEDIA[brand].photos.map((p) => p.src));
