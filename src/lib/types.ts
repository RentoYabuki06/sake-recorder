import type { Category } from "./categories";

export type DrinkLog = {
  id: string;
  user_id: string;
  name: string;
  category: Category;
  subtype: string | null;
  producer: string | null;
  region: string | null;
  country: string | null;
  vintage: string | null;
  abv: number | null;
  description: string | null;
  rating: number | null;
  comment: string | null;
  drank_on: string; // YYYY-MM-DD
  place_name: string | null;
  place_lat: number | null;
  place_lng: number | null;
  origin_lat: number | null;
  origin_lng: number | null;
  photo_path: string | null;
  created_at: string;
};

export type DrinkInput = Omit<DrinkLog, "id" | "user_id" | "created_at">;

export type Candidate = Pick<
  DrinkInput,
  | "name"
  | "category"
  | "subtype"
  | "producer"
  | "region"
  | "country"
  | "vintage"
  | "abv"
  | "description"
  | "origin_lat"
  | "origin_lng"
> & { confidence: number };

export type RecommendationItem = {
  name: string;
  category: Category;
  producer: string | null;
  taste: string;
  reason: string;
};

export type Recommendation = {
  id: string;
  summary: string;
  items: RecommendationItem[];
  created_at: string;
};
