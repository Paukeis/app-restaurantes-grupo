export type UUID = string;

export type GroupRole = "owner" | "member";
export type AvailabilityStatus = "available" | "unavailable";
export type SelectionSource = "initial" | "replacement";

export interface Profile {
  id: UUID;
  display_name: string;
  avatar_url: string | null;
  created_at: string;
}

export interface Group {
  id: UUID;
  name: string;
  created_by: UUID;
  invite_code: string;
  created_at: string;
}

export interface GroupMember {
  group_id: UUID;
  user_id: UUID;
  role: GroupRole;
  is_active: boolean;
  joined_at: string;
  profile?: Profile | null;
}

export interface MemberMonthlyAvailability {
  group_id: UUID;
  user_id: UUID;
  year: number;
  month: number;
  status: AvailabilityStatus;
  updated_at: string;
}

export interface MonthlySelection {
  id: UUID;
  group_id: UUID;
  year: number;
  month: number;
  selected_user_id: UUID;
  selected_at: string;
  selection_source: SelectionSource;
  replaced_user_id: UUID | null;
  selected_profile?: Profile | null;
}

export interface Restaurant {
  id: UUID;
  name: string;
  instagram_url: string | null;
  menu_url: string | null;
  location_name: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
}

export interface RestaurantVisit {
  id: UUID;
  group_id: UUID;
  restaurant_id: UUID;
  chosen_by_user_id: UUID;
  year: number;
  month: number;
  visit_date: string | null;
  notes: string | null;
  created_at: string;
  restaurant?: Restaurant | null;
}

export interface Review {
  id: UUID;
  visit_id: UUID;
  user_id: UUID;
  rating: number;
  comment: string | null;
  created_at: string;
  profile?: Profile | null;
}

export interface YearlyRestaurantRanking {
  group_id: UUID;
  year: number;
  restaurant_id: UUID;
  restaurant_name: string;
  avg_rating: number | null;
  reviews_count: number;
  visits_count: number;
}

export interface GroupOverview extends Group {
  monthly_selection?: MonthlySelection | null;
  monthly_visit?: RestaurantVisit | null;
}
