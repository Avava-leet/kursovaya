import { pool } from "../config/database";
import { FishingLocation, FishSpecies, VoyageLocation } from "../models/index";

export class LocationService {
  async getAll(): Promise<FishingLocation[]> {
    const result = await pool.query("SELECT * FROM fishing_locations ORDER BY name");
    return result.rows;
  }

  async getById(id: number): Promise<FishingLocation | null> {
    const result = await pool.query("SELECT * FROM fishing_locations WHERE id = $1", [id]);
    return result.rows[0] || null;
  }

  async create(data: Omit<FishingLocation, "id" | "created_at">): Promise<FishingLocation> {
    const result = await pool.query(
      "INSERT INTO fishing_locations (name, description) VALUES ($1, $2) RETURNING *",
      [data.name, data.description]
    );
    return result.rows[0];
  }

  async update(id: number, data: Partial<FishingLocation>): Promise<FishingLocation | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (data.name !== undefined) { fields.push(`name = $${idx++}`); values.push(data.name); }
    if (data.description !== undefined) { fields.push(`description = $${idx++}`); values.push(data.description); }

    if (fields.length === 0) return null;
    values.push(id);

    const result = await pool.query(
      `UPDATE fishing_locations SET ${fields.join(", ")} WHERE id = $${idx} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  async delete(id: number): Promise<boolean> {
    const result = await pool.query("DELETE FROM fishing_locations WHERE id = $1 RETURNING id", [id]);
    return (result.rowCount ?? 0) > 0;
  }
}

export class SpeciesService {
  async getAll(): Promise<FishSpecies[]> {
    const result = await pool.query("SELECT * FROM fish_species ORDER BY name");
    return result.rows;
  }

  async create(name: string): Promise<FishSpecies> {
    const result = await pool.query(
      "INSERT INTO fish_species (name) VALUES ($1) RETURNING *",
      [name]
    );
    return result.rows[0];
  }

  async delete(id: number): Promise<boolean> {
    const result = await pool.query("DELETE FROM fish_species WHERE id = $1 RETURNING id", [id]);
    return (result.rowCount ?? 0) > 0;
  }
}

export class VoyageLocationService {
  async create(data: Omit<VoyageLocation, "id">): Promise<VoyageLocation> {
    const result = await pool.query(
      `INSERT INTO voyage_locations (voyage_id, location_id, arrival_date, departure_date)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [data.voyage_id, data.location_id, data.arrival_date, data.departure_date || null]
    );
    return result.rows[0];
  }

  async update(id: number, data: Partial<VoyageLocation>): Promise<VoyageLocation | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (data.location_id !== undefined) { fields.push(`location_id = $${idx++}`); values.push(data.location_id); }
    if (data.arrival_date !== undefined) { fields.push(`arrival_date = $${idx++}`); values.push(data.arrival_date); }
    if (data.departure_date !== undefined) { fields.push(`departure_date = $${idx++}`); values.push(data.departure_date); }

    if (fields.length === 0) return null;
    values.push(id);

    const result = await pool.query(
      `UPDATE voyage_locations SET ${fields.join(", ")} WHERE id = $${idx} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  async delete(id: number): Promise<boolean> {
    const result = await pool.query("DELETE FROM voyage_locations WHERE id = $1 RETURNING id", [id]);
    return (result.rowCount ?? 0) > 0;
  }
}
