import { pool } from "../config/database";
import { Catch } from "../models/index";

export class CatchService {
  async getAll(): Promise<Catch[]> {
    const result = await pool.query(`
      SELECT ca.*, fs.name AS species_name,
             fl.name AS location_name,
             v.voyage_code
      FROM catches ca
      JOIN fish_species fs ON ca.species_id = fs.id
      LEFT JOIN voyage_locations vl ON ca.voyage_location_id = vl.id
      LEFT JOIN fishing_locations fl ON vl.location_id = fl.id
      JOIN voyages v ON ca.voyage_id = v.id
      ORDER BY ca.catch_date DESC
    `);
    return result.rows;
  }

  async create(data: {
    voyage_id: number;
    voyage_location_id?: number;
    species_id: number;
    weight_kg: number;
    catch_date: string;
  }): Promise<Catch> {
    const result = await pool.query(
      `INSERT INTO catches (voyage_id, voyage_location_id, species_id, weight_kg, catch_date)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [data.voyage_id, data.voyage_location_id || null, data.species_id, data.weight_kg, data.catch_date]
    );
    return result.rows[0];
  }

  async update(id: number, data: Partial<Catch>): Promise<Catch | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (data.species_id !== undefined) { fields.push(`species_id = $${idx++}`); values.push(data.species_id); }
    if (data.weight_kg !== undefined) { fields.push(`weight_kg = $${idx++}`); values.push(data.weight_kg); }
    if (data.catch_date !== undefined) { fields.push(`catch_date = $${idx++}`); values.push(data.catch_date); }
    if (data.voyage_location_id !== undefined) { fields.push(`voyage_location_id = $${idx++}`); values.push(data.voyage_location_id); }

    if (fields.length === 0) return null;
    values.push(id);

    const result = await pool.query(
      `UPDATE catches SET ${fields.join(", ")} WHERE id = $${idx} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  async delete(id: number): Promise<boolean> {
    const result = await pool.query("DELETE FROM catches WHERE id = $1 RETURNING id", [id]);
    return (result.rowCount ?? 0) > 0;
  }
}
