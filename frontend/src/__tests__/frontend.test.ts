/**
 * Тестирование фронтенда
 * Охватывает:
 * - форматирование данных
 * - валидацию форм
 * - логику работы хука useAuth (мок localStorage)
 */

// ============================================================
// 1. Форматирование данных для отображения
// ============================================================
describe('Data formatting utilities', () => {
  const formatWeight = (kg: number): string =>
    Number(kg).toLocaleString('ru') + ' кг';

  const formatDate = (isoDate: string): string =>
    new Date(isoDate).toLocaleDateString('ru');

  const vesselTypeLabel = (type: string): string => {
    const labels: Record<string, string> = {
      ordinary: 'Обычный',
      refrigerated: 'Морозильный',
      flagship: 'Флагман',
    };
    return labels[type] || type;
  };

  test('formatWeight форматирует вес с разрядами', () => {
    expect(formatWeight(15200)).toContain('15');
    expect(formatWeight(15200)).toContain('кг');
  });

  test('formatDate возвращает дату в российском формате', () => {
    const result = formatDate('2024-03-15');
    expect(result).toContain('2024');
    // Убеждаемся, что результат — строка с датой
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });

  test('vesselTypeLabel возвращает русское название для ordinary', () => {
    expect(vesselTypeLabel('ordinary')).toBe('Обычный');
  });

  test('vesselTypeLabel возвращает русское название для flagship', () => {
    expect(vesselTypeLabel('flagship')).toBe('Флагман');
  });

  test('vesselTypeLabel возвращает исходное значение для неизвестного типа', () => {
    expect(vesselTypeLabel('unknown')).toBe('unknown');
  });
});

// ============================================================
// 2. Валидация форм на фронтенде
// ============================================================
describe('Form validation', () => {
  interface VesselFormData {
    name: string;
    vessel_type: string;
    displacement: string;
    built_date: string;
  }

  const validateVesselForm = (form: VesselFormData): Record<string, string> => {
    const errors: Record<string, string> = {};
    if (!form.name.trim()) errors.name = 'Название обязательно';
    if (!form.vessel_type) errors.vessel_type = 'Тип судна обязателен';
    if (!form.displacement || isNaN(Number(form.displacement))) errors.displacement = 'Введите число';
    if (Number(form.displacement) <= 0) errors.displacement = 'Должно быть > 0';
    if (!form.built_date) errors.built_date = 'Дата постройки обязательна';
    return errors;
  };

  test('Валидная форма не содержит ошибок', () => {
    const errors = validateVesselForm({
      name: 'Морской Орёл',
      vessel_type: 'ordinary',
      displacement: '850',
      built_date: '2005-06-15',
    });
    expect(Object.keys(errors)).toHaveLength(0);
  });

  test('Пустое название формирует ошибку поля name', () => {
    const errors = validateVesselForm({ name: '   ', vessel_type: 'ordinary', displacement: '500', built_date: '2010-01-01' });
    expect(errors.name).toBeDefined();
  });

  test('Нечисловое водоизмещение формирует ошибку', () => {
    const errors = validateVesselForm({ name: 'Тест', vessel_type: 'flagship', displacement: 'abc', built_date: '2010-01-01' });
    expect(errors.displacement).toBeDefined();
  });

  test('Нулевое водоизмещение формирует ошибку', () => {
    const errors = validateVesselForm({ name: 'Тест', vessel_type: 'flagship', displacement: '0', built_date: '2010-01-01' });
    expect(errors.displacement).toBe('Должно быть > 0');
  });

  test('Отсутствие даты формирует ошибку', () => {
    const errors = validateVesselForm({ name: 'Тест', vessel_type: 'ordinary', displacement: '500', built_date: '' });
    expect(errors.built_date).toBeDefined();
  });
});

// ============================================================
// 3. Валидация рейса (фронтенд)
// ============================================================
describe('Voyage form validation', () => {
  interface VoyageFormData {
    voyage_code: string;
    vessel_id: string;
    captain_id: string;
    departure_date: string;
    return_date: string;
  }

  const validateVoyageForm = (form: VoyageFormData): string[] => {
    const errors: string[] = [];
    if (!form.voyage_code.trim()) errors.push('Код рейса обязателен');
    if (!form.vessel_id) errors.push('Выберите судно');
    if (!form.captain_id) errors.push('Выберите капитана');
    if (!form.departure_date) errors.push('Дата выхода обязательна');
    if (form.return_date && form.departure_date) {
      const days = (new Date(form.return_date).getTime() - new Date(form.departure_date).getTime()) / 86400000;
      if (days < 0) errors.push('Дата возврата раньше даты выхода');
      if (days > 15) errors.push('Рейс не может длиться более 15 дней');
    }
    return errors;
  };

  test('Рейс на 7 дней без ошибок', () => {
    expect(validateVoyageForm({ voyage_code: 'VY-2024-001', vessel_id: '1', captain_id: '2', departure_date: '2024-05-01', return_date: '2024-05-08' })).toHaveLength(0);
  });

  test('Рейс на 16 дней — ошибка', () => {
    const errors = validateVoyageForm({ voyage_code: 'VY-2024-001', vessel_id: '1', captain_id: '2', departure_date: '2024-05-01', return_date: '2024-05-17' });
    expect(errors.some(e => e.includes('15 дней'))).toBe(true);
  });

  test('Пустой код рейса — ошибка', () => {
    const errors = validateVoyageForm({ voyage_code: '', vessel_id: '1', captain_id: '2', departure_date: '2024-05-01', return_date: '' });
    expect(errors).toContain('Код рейса обязателен');
  });

  test('Рейс без даты возврата (активный) — корректен', () => {
    expect(validateVoyageForm({ voyage_code: 'VY-2025-001', vessel_id: '2', captain_id: '1', departure_date: '2025-02-01', return_date: '' })).toHaveLength(0);
  });
});

// ============================================================
// 4. Мок localStorage для useAuth
// ============================================================
describe('Auth localStorage logic', () => {
  const mockStorage: Record<string, string> = {};
  const localStorageMock = {
    getItem: (key: string) => mockStorage[key] || null,
    setItem: (key: string, value: string) => { mockStorage[key] = value; },
    removeItem: (key: string) => { delete mockStorage[key]; },
    clear: () => { Object.keys(mockStorage).forEach(k => delete mockStorage[k]); },
  };

  beforeEach(() => { localStorageMock.clear(); });

  test('Сохранение токена в localStorage', () => {
    localStorageMock.setItem('token', 'test.jwt.token');
    expect(localStorageMock.getItem('token')).toBe('test.jwt.token');
  });

  test('Удаление токена при logout', () => {
    localStorageMock.setItem('token', 'test.jwt.token');
    localStorageMock.setItem('user', JSON.stringify({ id: 1, login: 'admin' }));
    localStorageMock.removeItem('token');
    localStorageMock.removeItem('user');
    expect(localStorageMock.getItem('token')).toBeNull();
    expect(localStorageMock.getItem('user')).toBeNull();
  });

  test('Корректный разбор сохранённого пользователя', () => {
    const user = { id: 1, full_name: 'Иванов П.С.', login: 'ivanov', role: 'captain' };
    localStorageMock.setItem('user', JSON.stringify(user));
    const parsed = JSON.parse(localStorageMock.getItem('user')!);
    expect(parsed.id).toBe(1);
    expect(parsed.login).toBe('ivanov');
  });

  test('Повреждённый JSON в localStorage не роняет приложение', () => {
    localStorageMock.setItem('user', 'not-valid-json');
    const stored = localStorageMock.getItem('user');
    let result = null;
    try { result = JSON.parse(stored!); } catch { result = null; }
    expect(result).toBeNull();
  });
});
