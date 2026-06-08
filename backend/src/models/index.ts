export interface Vessel {
  id: number;
  name: string;
  vessel_type: "ordinary" | "refrigerated" | "flagship";
  displacement: number;
  built_date: string;
  created_at?: string;
}

export interface Captain {
  id: number;
  full_name: string;
  login: string;
  password_hash?: string;
  role: "captain" | "admin";
  created_at?: string;
}

export interface FishingLocation {
  id: number;
  name: string;
  description: string | null;
  created_at?: string;
}

export interface FishSpecies {
  id: number;
  name: string;
}

export interface Voyage {
  id: number;
  voyage_code: string;
  vessel_id: number;
  captain_id: number;
  departure_date: string;
  return_date: string | null;
  status: "active" | "completed";
  total_catch_kg: number;
  created_at?: string;
  // joined
  vessel_name?: string;
  vessel_type?: string;
  captain_name?: string;
}

export interface VoyageLocation {
  id: number;
  voyage_id: number;
  location_id: number;
  arrival_date: string;
  departure_date: string | null;
  // joined
  location_name?: string;
}

export interface Catch {
  id: number;
  voyage_id: number;
  voyage_location_id: number | null;
  species_id: number;
  weight_kg: number;
  catch_date: string;
  created_at?: string;
  // joined
  species_name?: string;
  location_name?: string;
}

export interface AuditLog {
  id: number;
  user_id: number | null;
  user_login: string;
  action: string;
  entity_type: string | null;
  entity_id: number | null;
  details: string | null;
  ip_address: string | null;
  created_at: string;
}
