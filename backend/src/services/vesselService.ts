// Паттерн: Repository — инкапсуляция работы с хранилищем данных
import { pool } from "../config/database";
import { Vessel } from "../models/index";

export class VesselService {
  async getAll(): Promise<Vessel[]> {
    const result = await pool.query(
      "SELECT * FROM vessels ORDER BY name"
    );
    return result.rows;
  }

  async getById(id: number): Promise<Vessel | null> {
    const result = await pool.query("SELECT * FROM vessels WHERE id = $1", [id]);
    return result.rows[0] || null;
  }

  async create(data: Omit<Vessel, "id" | "created_at">): Promise<Vessel> {
    const { name, vessel_type, displacement, built_date } = data;
    const result = await pool.query(
      `INSERT INTO vessels (name, vessel_type, displacement, built_date)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [name, vessel_type, displacement, built_date]
    );
    return result.rows[0];
  }

  async update(id: number, data: Partial<Omit<Vessel, "id" | "created_at">>): Promise<Vessel | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (data.name !== undefined) { fields.push(`name = $${idx++}`); values.push(data.name); }
    if (data.vessel_type !== undefined) { fields.push(`vessel_type = $${idx++}`); values.push(data.vessel_type); }
    if (data.displacement !== undefined) { fields.push(`displacement = $${idx++}`); values.push(data.displacement); }
    if (data.built_date !== undefined) { fields.push(`built_date = $${idx++}`); values.push(data.built_date); }

    if (fields.length === 0) return null;
    values.push(id);

    const result = await pool.query(
      `UPDATE vessels SET ${fields.join(", ")} WHERE id = $${idx} RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  async delete(id: number): Promise<boolean> {
    const result = await pool.query("DELETE FROM vessels WHERE id = $1 RETURNING id", [id]);
    return (result.rowCount ?? 0) > 0;
  }
}
