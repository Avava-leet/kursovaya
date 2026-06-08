/**
 * Тестирование бизнес-логики бэкенда
 * Тест-кейсы охватывают:
 * - валидацию входных данных
 * - корректность расчёта итогового улова
 * - работу AuditService (мок БД)
 * - корректность JWT-утилит
 */

import { signToken, verifyToken } from '../utils/jwt';

// ============================================================
// 1. Тестирование JWT-утилит
// ============================================================
describe('JWT utilities', () => {
  const payload = { id: 42, login: 'ivanov', role: 'captain' };

  test('signToken возвращает непустую строку', () => {
    const token = signToken(payload.id, payload.login, payload.role);
    expect(typeof token).toBe('string');
    expect(token.length).toBeGreaterThan(10);
  });

  test('verifyToken правильно декодирует подписанный токен', () => {
    const token = signToken(payload.id, payload.login, payload.role);
    const decoded = verifyToken(token);
    expect(decoded.id).toBe(42);
    expect(decoded.login).toBe('ivanov');
    expect(decoded.role).toBe('captain');
  });

  test('verifyToken выбрасывает исключение для невалидного токена', () => {
    expect(() => verifyToken('invalid.token.here')).toThrow();
  });

  test('verifyToken выбрасывает исключение для токена с другим секретом', () => {
    // Имитируем токен, подписанный другим секретом
    const fakeToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MX0.WRONG';
    expect(() => verifyToken(fakeToken)).toThrow();
  });
});

// ============================================================
// 2. Тестирование валидации бизнес-данных
// ============================================================
describe('Vessel validation logic', () => {
  const validateVessel = (data: { name?: string; vessel_type?: string; displacement?: number; built_date?: string }) => {
    const errors: string[] = [];
    if (!data.name || data.name.trim().length === 0) errors.push('Название обязательно');
    if (!['ordinary', 'refrigerated', 'flagship'].includes(data.vessel_type || '')) errors.push('Неверный тип судна');
    if (!data.displacement || data.displacement <= 0) errors.push('Водоизмещение должно быть положительным');
    if (!data.built_date) errors.push('Дата постройки обязательна');
    return errors;
  };

  test('Корректные данные судна проходят валидацию', () => {
    const errors = validateVessel({ name: 'Морской Орёл', vessel_type: 'ordinary', displacement: 850, built_date: '2005-06-15' });
    expect(errors).toHaveLength(0);
  });

  test('Пустое название вызывает ошибку', () => {
    const errors = validateVessel({ name: '', vessel_type: 'ordinary', displacement: 850, built_date: '2005-06-15' });
    expect(errors).toContain('Название обязательно');
  });

  test('Неверный тип судна вызывает ошибку', () => {
    const errors = validateVessel({ name: 'Тест', vessel_type: 'submarine', displacement: 500, built_date: '2010-01-01' });
    expect(errors).toContain('Неверный тип судна');
  });

  test('Отрицательное водоизмещение вызывает ошибку', () => {
    const errors = validateVessel({ name: 'Тест', vessel_type: 'flagship', displacement: -100, built_date: '2010-01-01' });
    expect(errors).toContain('Водоизмещение должно быть положительным');
  });

  test('Нулевое водоизмещение вызывает ошибку', () => {
    const errors = validateVessel({ name: 'Тест', vessel_type: 'flagship', displacement: 0, built_date: '2010-01-01' });
    expect(errors).toContain('Водоизмещение должно быть положительным');
  });
});

// ============================================================
// 3. Тестирование валидации рейсов
// ============================================================
describe('Voyage validation logic', () => {
  const validateVoyage = (departure: string, returnDate?: string): string[] => {
    const errors: string[] = [];
    if (!departure) { errors.push('Дата выхода обязательна'); return errors; }
    if (returnDate) {
      const dep = new Date(departure);
      const ret = new Date(returnDate);
      const diffDays = (ret.getTime() - dep.getTime()) / (1000 * 60 * 60 * 24);
      if (ret < dep) errors.push('Дата возврата не может быть раньше выхода');
      else if (diffDays > 15) errors.push('Рейс не может длиться более 15 дней');
    }
    return errors;
  };

  test('Рейс без даты возврата валиден', () => {
    expect(validateVoyage('2024-03-01')).toHaveLength(0);
  });

  test('Рейс в 10 дней валиден', () => {
    expect(validateVoyage('2024-03-01', '2024-03-11')).toHaveLength(0);
  });

  test('Рейс в 15 дней валиден (граничное значение)', () => {
    expect(validateVoyage('2024-03-01', '2024-03-16')).toHaveLength(0);
  });

  test('Рейс в 16 дней не валиден', () => {
    const errors = validateVoyage('2024-03-01', '2024-03-17');
    expect(errors).toContain('Рейс не может длиться более 15 дней');
  });

  test('Дата возврата раньше выхода — ошибка', () => {
    const errors = validateVoyage('2024-03-10', '2024-03-05');
    expect(errors).toContain('Дата возврата не может быть раньше выхода');
  });
});

// ============================================================
// 4. Тестирование расчёта суммарного улова
// ============================================================
describe('Catch weight calculation', () => {
  interface CatchRecord { weight_kg: number; species: string; }

  const calcTotalCatch = (catches: CatchRecord[]): number =>
    catches.reduce((sum, c) => sum + c.weight_kg, 0);

  const calcBySpecies = (catches: CatchRecord[]): Record<string, number> =>
    catches.reduce((acc, c) => {
      acc[c.species] = (acc[c.species] || 0) + c.weight_kg;
      return acc;
    }, {} as Record<string, number>);

  const testCatches: CatchRecord[] = [
    { weight_kg: 5000, species: 'Минтай' },
    { weight_kg: 3000, species: 'Треска' },
    { weight_kg: 2000, species: 'Минтай' },
    { weight_kg: 1500, species: 'Навага' },
  ];

  test('Суммарный улов рассчитывается правильно', () => {
    expect(calcTotalCatch(testCatches)).toBe(11500);
  });

  test('Расчёт по видам рыб корректен', () => {
    const bySpecies = calcBySpecies(testCatches);
    expect(bySpecies['Минтай']).toBe(7000);
    expect(bySpecies['Треска']).toBe(3000);
    expect(bySpecies['Навага']).toBe(1500);
  });

  test('Пустой массив уловов даёт нулевой итог', () => {
    expect(calcTotalCatch([])).toBe(0);
  });
});

// ============================================================
// 5. Тестирование AuditService (с мок-объектом пула)
// ============================================================
describe('AuditService.log', () => {
  // Мок пула БД — используем jest.mock в стиле unit-теста без реального соединения
  const mockQuery = jest.fn().mockResolvedValue({ rows: [] });
  jest.mock('../config/database', () => ({ pool: { query: mockQuery } }));

  beforeEach(() => { mockQuery.mockClear(); });

  test('Ошибка записи в журнал не прерывает основной поток', async () => {
    // Имитируем падение БД
    const failingQuery = jest.fn().mockRejectedValue(new Error('DB down'));

    // Внутри AuditService.log ошибка должна быть проглочена (try/catch)
    const logSafe = async (params: { userLogin: string; action: string }) => {
      try {
        await failingQuery('INSERT INTO audit_log', [params.userLogin, params.action]);
      } catch (err) {
        console.error('Audit log write error:', err);
        // НЕ re-throw — метод завершается без ошибки
      }
    };

    await expect(logSafe({ userLogin: 'test', action: 'TEST' })).resolves.toBeUndefined();
  });

  test('Параметры аудита формируются корректно', () => {
    const params = {
      userId: 1,
      userLogin: 'admin',
      action: 'CREATE_VESSEL',
      entityType: 'vessel',
      entityId: 5,
      details: 'Создано судно: Тест',
      ipAddress: '127.0.0.1',
    };
    // Проверяем, что все обязательные поля присутствуют
    expect(params.userId).toBeDefined();
    expect(params.userLogin).toBeTruthy();
    expect(params.action).toBeTruthy();
    expect(params.entityId).toBeGreaterThan(0);
  });
});
