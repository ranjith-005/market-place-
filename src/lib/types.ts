export type Category = { id: number; parent_id: number | null; slug: string; name: string };

export type Stats = {
  review_count: number;
  verified_count: number;
  avg_rating: number;
  rank_score: number;
};

export type Service = { focus_pct: number; categories: Pick<Category, "id" | "slug" | "name"> };

export type Provider = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  website: string | null;
  hq_city: string | null;
  hq_country: string | null;
  team_size: string | null;
  hourly_rate: string | null;
  min_project: number | null;
  founded: number | null;
  verified_tier: "none" | "verified" | "premier";
  owner_id: string | null;
  provider_stats: Stats | null;
  provider_services: Service[];
};

export type Review = {
  id: string;
  reviewer_name: string;
  reviewer_title: string | null;
  reviewer_company: string;
  project_title: string;
  project_budget: number | null;
  project_months: number | null;
  rating_quality: number;
  rating_schedule: number;
  rating_cost: number;
  rating_refer: number;
  overall: number;
  background: string;
  outcome: string;
  verified: boolean;
  status: "pending" | "published" | "rejected";
  provider_response: string | null;
  created_at: string;
};

export const TEAM_SIZES = ["2-9", "10-49", "50-249", "250-999", "1000+"] as const;
export const RATES = ["<25", "25-49", "50-99", "100-149", "150-199", "200+"] as const;
export const MIN_PROJECTS = [1000, 5000, 10000, 25000, 50000] as const;
