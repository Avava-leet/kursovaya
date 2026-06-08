import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";

import authRouter from "./routes/auth";
import vesselsRouter from "./routes/vessels";
import voyagesRouter from "./routes/voyages";
import { locationsRouter, speciesRouter, reportsRouter, captainsRouter } from "./routes/other";
import { errorHandler } from "./middleware/errorHandler";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8080;

// Безопасность
app.use(helmet());
app.use(cors({
  origin: ["http://localhost:3000", "http://localhost:5173"],
  credentials: true,
}));

// Парсинг тела запросов
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ограничение частоты запросов
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: "Слишком много запросов с данного IP",
});
app.use("/api", limiter);

// Маршруты
app.use("/api/auth", authRouter);
app.use("/api/vessels", vesselsRouter);
app.use("/api/voyages", voyagesRouter);
app.use("/api/locations", locationsRouter);
app.use("/api/species", speciesRouter);
app.use("/api/reports", reportsRouter);
app.use("/api/captains", captainsRouter);

// Проверка работоспособности
app.get("/health", (_req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

// Обработчик ошибок (должен быть последним)
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
  console.log("API маршруты:");
  console.log("  POST /api/auth/login");
  console.log("  GET  /api/vessels");
  console.log("  GET  /api/voyages");
  console.log("  GET  /api/locations");
  console.log("  GET  /api/species");
  console.log("  GET  /api/reports/vessel-summary");
});

export default app;
