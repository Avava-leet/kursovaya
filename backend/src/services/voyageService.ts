import { pool } from "../config/database";
import { Voyage, VoyageLocation, Catch } from "../models/index";

export class VoyageService {
  async getAll(): Promise<Voyage[]> {
    const result = await pool.query(`
      SELECT v.*,
             ve.name AS vessel_name,
             ve.vessel_type,
             c.full_name AS captain_name
      FROM voyages v
      JOIN vessels ve ON v.vessel_id = ve.id
      JOIN captains c ON v.captain_id = c.id
      ORDER BY v.departure_date DESC
    `);
    return result.rows;
  }

  async getById(id: number): Promise<Voyage | null> {
    const result = await pool.query(`
      SELECT v.*,
             ve.name AS vessel_name,
             ve.vessel_type,
             c.full_name AS captain_name
      FROM voyages v
      JOIN vessels ve ON v.vessel_id = ve.id
      JOIN captains c ON v.captain_id = c.id
      WHERE v.id = $1
    `, [id]);
    return result.rows[0] || null;
  }

  async create(data: {
    voyage_code: string;
    vessel_id: number;
    captain_id: number;
    departure_date: string;
    return_date?: string;
  }): Promise<Voyage> {
    const result = await pool.query(
      `INSERT INTO voyages (voyage_code, vessel_id, captain_id, departure_date, return_date)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [data.voyage_code, data.vessel_id, data.captain_id, data.departure_date, data.return_date || null]
    );
    return result.rows[0];
  }

  async update(id: number, data: Partial<Voyage>): Promise<Voyage | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (data.vessel_id !== undefined) { fields.push(`vessel_id = $${idx++}`); values.push(data.vessel_id); }
    if (data.captain_id !== undefined) { fields.push(`captain_id = $${idx++}`); values.push(data.captain_id); }
    if (data.departure_date !== undefined) { fields.push(`departure_date = $${idx++}`); values.push(data.departure_date); }
    if (data.return_date !== undefined) { fields.push(`return_date = $${idx++}`); values.push(data.return_date); }
    if (data.status !== undefined) { fields.push(`status = $${idx++}`); values.push(data.status); }
    if (data.total_catch_kg !== undefined) { fields.push(`total_catch_kg = $${idx++}`); values.push(data.total_catch_kg); }

    if (fields.length === 0) return null;
    values.push(id);

    const result = await pool.query(
      `UPDATE voyages SET ${fields.join(", ")} WHERE id = $${idx} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  async delete(id: number): Promise<boolean> {
    const result = await pool.query("DELETE FROM voyages WHERE id = $1 RETURNING id", [id]);
    return (result.rowCount ?? 0) > 0;
  }

  // Получить места лова рейса
  async getLocations(voyageId: number): Promise<VoyageLocation[]> {
    const result = await pool.query(`
      SELECT vl.*, fl.name AS location_name
      FROM voyage_locations vl
      JOIN fishing_locations fl ON vl.location_id = fl.id
      WHERE vl.voyage_id = $1
      ORDER BY vl.arrival_date
    `, [voyageId]);
    return result.rows;
  }

  // Получить уловы рейса
  async getCatches(voyageId: number): Promise<Catch[]> {
    const result = await pool.query(`
      SELECT ca.*, fs.name AS species_name, fl.name AS location_name
      FROM catches ca
      JOIN fish_species fs ON ca.species_id = fs.id
      LEFT JOIN voyage_locations vl ON ca.voyage_location_id = vl.id
      LEFT JOIN fishing_locations fl ON vl.location_id = fl.id
      WHERE ca.voyage_id = $1
      ORDER BY ca.catch_date
    `, [voyageId]);
    return result.rows;
  }

  // Пересчитать суммарный улов рейса
  async recalcTotalCatch(voyageId: number): Promise<void> {
    await pool.query(`
      UPDATE voyages
      SET total_catch_kg = COALESCE((SELECT SUM(weight_kg) FROM catches WHERE voyage_id = $1), 0)
      WHERE id = $1
    `, [voyageId]);
  }
}
