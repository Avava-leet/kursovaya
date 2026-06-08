# Рыболовная Фирма — Информационная Система

Система управления флотилией рыболовных судов. Разработана в рамках курсового проекта по дисциплине «Создание программного обеспечения».

## Технологический стек

**Бэкенд:**
- Node.js + Express + TypeScript
- PostgreSQL (через pg)
- JWT (jsonwebtoken) + bcryptjs
- Паттерн Singleton для пула соединений БД

**Фронтенд:**
- React 18 + TypeScript
- Vite
- React Router v6
- Axios с интерцепторами (паттерн Observer)

## Паттерны проектирования

1. **Singleton** — `DatabasePool` в `backend/src/config/database.ts`. Обеспечивает единственный экземпляр пула соединений с PostgreSQL на всё приложение.
2. **Repository** — все сервисы (`VesselService`, `VoyageService`, `CatchService` и др.) инкапсулируют логику работы с БД, изолируя контроллеры от SQL-запросов.
3. **Observer** — axios interceptors в `frontend/src/api/client.ts` подписываются на события запросов и ответов, реализуя сквозную логику авторизации и обработки 401.

## Быстрый старт

### Предварительные требования
- Node.js >= 18
- PostgreSQL >= 14

### База данных
```bash
createdb trawler_db
psql -d trawler_db -f database/schema.sql
psql -d trawler_db -f database/seed.sql
```

### Бэкенд
```bash
cd backend
cp .env.example .env          # заполнить данные БД
npm install
npm run dev                    # http://localhost:8080
# Первый запуск: POST http://localhost:8080/api/auth/setup-admin
```

### Фронтенд
```bash
cd frontend
npm install
npm run dev                    # http://localhost:5173
```

### Тестирование
```bash
# Бэкенд
cd backend && npm test

# Фронтенд
cd frontend && npm test
```

## Учётные данные по умолчанию (seed)

| Логин   | Пароль      | Роль          |
|---------|-------------|---------------|
| admin   | admin123    | Администратор |
| ivanov  | password123 | Капитан       |
| smirnov | password123 | Капитан       |
| kozlov  | password123 | Капитан       |

## Структура проекта

```
trawler-project/
├── backend/
│   └── src/
│       ├── config/      # Singleton пул БД
│       ├── middleware/  # JWT-аутентификация, обработка ошибок
│       ├── models/      # TypeScript-интерфейсы сущностей
│       ├── routes/      # Маршруты REST API
│       ├── services/    # Repository-сервисы
│       └── utils/       # JWT, AuditService
├── frontend/
│   └── src/
│       ├── api/         # Axios-клиент (Observer)
│       ├── components/  # Переиспользуемые компоненты
│       ├── hooks/       # useAuth
│       ├── pages/       # Страницы приложения
│       ├── styles/      # Глобальные стили
│       └── types/       # TypeScript-типы
└── database/
    ├── schema.sql       # DDL схема (8 таблиц + audit_log)
    └── seed.sql         # Тестовые данные
```

## API-эндпоинты

| Метод | URL | Описание |
|-------|-----|----------|
| POST | /api/auth/login | Вход в систему |
| GET | /api/vessels | Список судов |
| GET | /api/voyages | Список рейсов |
| GET | /api/voyages/:id/catches | Уловы рейса |
| GET | /api/locations | Места лова |
| GET | /api/species | Виды рыб |
| GET | /api/reports/vessel-summary | Суда и улов |
| GET | /api/reports/top-pollock-vessel | Лидер по минтаю |
| GET | /api/reports/top-vessel | Судно-лидер |
| GET | /api/reports/best-location | Лучшее место |
| GET | /api/reports/busiest-day/:id | Оживлённый день |
| GET | /api/reports/audit-log | Журнал аудита |

## Журнал аудита

Все мутирующие операции (создание, обновление, удаление) записываются в таблицу `audit_log` согласно **ГОСТ Р ИСО/МЭК 27001-2012, приложение A.12.4**. Журнал доступен администратору в разделе «Журнал аудита».
