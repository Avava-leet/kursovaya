import { pool } from "../config/database";

export class ReportService {
  // Список судов с общим весом улова
  async getVesselCatchSummary() {
    const result = await pool.query(`
      SELECT ve.id, ve.name, ve.vessel_type,
             COALESCE(SUM(c.weight_kg), 0) AS total_catch_kg
      FROM vessels ve
      LEFT JOIN voyages v ON ve.id = v.vessel_id
      LEFT JOIN catches c ON v.id = c.voyage_id
      GROUP BY ve.id, ve.name, ve.vessel_type
      ORDER BY total_catch_kg DESC
    `);
    return result.rows;
  }

  // Судно с наибольшим уловом минтая
  async getTopPollockVessel() {
    const result = await pool.query(`
      SELECT ve.name AS vessel_name, SUM(c.weight_kg) AS pollock_kg
      FROM catches c
      JOIN fish_species fs ON c.species_id = fs.id
      JOIN voyages v ON c.voyage_id = v.id
      JOIN vessels ve ON v.vessel_id = ve.id
      WHERE fs.name = 'Минтай'
      GROUP BY ve.id, ve.name
      ORDER BY pollock_kg DESC
      LIMIT 1
    `);
    return result.rows[0] || null;
  }

  // Место с наиболее удачным рейсом
  async getBestLocation() {
    const result = await pool.query(`
      SELECT fl.name AS location_name, SUM(c.weight_kg) AS total_kg
      FROM catches c
      JOIN voyage_locations vl ON c.voyage_location_id = vl.id
      JOIN fishing_locations fl ON vl.location_id = fl.id
      GROUP BY fl.id, fl.name
      ORDER BY total_kg DESC
      LIMIT 1
    `);
    return result.rows[0] || null;
  }

  // Судно с максимальным уловом
  async getTopVessel() {
    const result = await pool.query(`
      SELECT ve.name AS vessel_name, SUM(c.weight_kg) AS total_kg
      FROM catches c
      JOIN voyages v ON c.voyage_id = v.id
      JOIN vessels ve ON v.vessel_id = ve.id
      GROUP BY ve.id, ve.name
      ORDER BY total_kg DESC
      LIMIT 1
    `);
    return result.rows[0] || null;
  }

  // Место и дата с максимальным уловом
  async getBestLocationAndDate() {
    const result = await pool.query(`
      SELECT fl.name AS location_name, c.catch_date, SUM(c.weight_kg) AS day_total_kg
      FROM catches c
      JOIN voyage_locations vl ON c.voyage_location_id = vl.id
      JOIN fishing_locations fl ON vl.location_id = fl.id
      GROUP BY fl.id, fl.name, c.catch_date
      ORDER BY day_total_kg DESC
      LIMIT 1
    `);
    return result.rows[0] || null;
  }

  // В какой день на заданном месте было больше всего судов
  async getBusiestDayAtLocation(locationId: number) {
    const result = await pool.query(`
      SELECT vl.arrival_date, COUNT(DISTINCT v.vessel_id) AS vessel_count
      FROM voyage_locations vl
      JOIN voyages v ON vl.voyage_id = v.id
      WHERE vl.location_id = $1
      GROUP BY vl.arrival_date
      ORDER BY vessel_count DESC, vl.arrival_date DESC
      LIMIT 1
    `, [locationId]);
    return result.rows[0] || null;
  }

  // Получить журнал аудита
  async getAuditLog(limit = 100) {
    const result = await pool.query(
      `SELECT * FROM audit_log ORDER BY created_at DESC LIMIT $1`,
      [limit]
    );
    return result.rows;
  }
}
