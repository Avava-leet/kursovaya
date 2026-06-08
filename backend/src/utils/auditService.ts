// Сервис аудита — ГОСТ Р ИСО/МЭК 27001-2012, приложение A.12.4
import { pool } from "../config/database";

export class AuditService {
  /**
   * Записать событие в журнал аудита
   */
  static async log(params: {
    userId: number | null;
    userLogin: string;
    action: string;
    entityType?: string;
    entityId?: number;
    details?: string;
    ipAddress?: string;
  }): Promise<void> {
    try {
      await pool.query(
        `INSERT INTO audit_log (user_id, user_login, action, entity_type, entity_id, details, ip_address)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          params.userId,
          params.userLogin,
          params.action,
          params.entityType || null,
          params.entityId || null,
          params.details || null,
          params.ipAddress || null,
        ]
      );
    } catch (err) {
      // Ошибка записи лога не должна прерывать основной запрос
      console.error("Audit log write error:", err);
    }
  }

  /**
   * Получить журнал аудита с пагинацией
   */
  static async getLog(limit = 100, offset = 0) {
    const result = await pool.query(
      `SELECT * FROM audit_log ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    return result.rows;
  }
}
