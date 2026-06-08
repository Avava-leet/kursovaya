// Паттерн: Singleton — единственный пул соединений на всё приложение
import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

class DatabasePool {
  private static instance: Pool;

  static getInstance(): Pool {
    if (!DatabasePool.instance) {
      DatabasePool.instance = new Pool({
        host: process.env.DB_HOST || "localhost",
        port: parseInt(process.env.DB_PORT || "5432"),
        user: process.env.DB_USER || "postgres",
        password: process.env.DB_PASSWORD || "postgres",
        database: process.env.DB_NAME || "trawler_db",
        max: 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 2000,
      });

      DatabasePool.instance.on("error", (err) => {
        console.error("Unexpected error on idle client", err);
      });
    }
    return DatabasePool.instance;
  }
}

export const pool = DatabasePool.getInstance();
