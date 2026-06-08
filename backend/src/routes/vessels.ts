import { Router } from "express";
import { VesselService } from "../services/vesselService";
import { authMiddleware, adminOnly, AuthRequest } from "../middleware/auth";
import { AuditService } from "../utils/auditService";

const router = Router();
const service = new VesselService();

router.get("/", authMiddleware, async (req, res) => {
  try {
    const data = await service.getAll();
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Ошибка получения списка судов" });
  }
});

router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const vessel = await service.getById(Number(req.params.id));
    if (!vessel) { res.status(404).json({ error: "Судно не найдено" }); return; }
    res.json(vessel);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Ошибка получения судна" });
  }
});

router.post("/", authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const { name, vessel_type, displacement, built_date } = req.body;
    if (!name || !vessel_type || !displacement || !built_date) {
      res.status(400).json({ error: "Все поля обязательны" });
      return;
    }
    const vessel = await service.create({ name, vessel_type, displacement: Number(displacement), built_date });
    await AuditService.log({ userId: req.user!.id, userLogin: req.user!.login, action: "CREATE_VESSEL", entityType: "vessel", entityId: vessel.id, details: `Создано судно: ${name}` });
    res.status(201).json(vessel);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("unique")) { res.status(400).json({ error: "Судно с таким названием уже существует" }); return; }
    console.error(err);
    res.status(500).json({ error: "Ошибка создания судна" });
  }
});

router.put("/:id", authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const vessel = await service.update(Number(req.params.id), req.body);
    if (!vessel) { res.status(404).json({ error: "Судно не найдено" }); return; }
    await AuditService.log({ userId: req.user!.id, userLogin: req.user!.login, action: "UPDATE_VESSEL", entityType: "vessel", entityId: vessel.id });
    res.json(vessel);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Ошибка обновления судна" });
  }
});

router.delete("/:id", authMiddleware, adminOnly, async (req: AuthRequest, res) => {
  try {
    const deleted = await service.delete(Number(req.params.id));
    if (!deleted) { res.status(404).json({ error: "Судно не найдено" }); return; }
    await AuditService.log({ userId: req.user!.id, userLogin: req.user!.login, action: "DELETE_VESSEL", entityType: "vessel", entityId: Number(req.params.id) });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Ошибка удаления судна" });
  }
});

export default router;
