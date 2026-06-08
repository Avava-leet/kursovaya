import React from 'react';
import { NavLink } from 'react-router-dom';
import { AuthUser } from '../../types';

interface Props {
  user: AuthUser;
}

export default function Sidebar({ user }: Props) {
  return (
    <aside className="sidebar">
      <nav>
        <span className="sidebar-section">Обзор</span>
        <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'active' : ''}>
          📊 Дашборд
        </NavLink>

        <span className="sidebar-section">Флотилия</span>
        <NavLink to="/vessels" className={({ isActive }) => isActive ? 'active' : ''}>
          🚢 Суда
        </NavLink>
        <NavLink to="/voyages" className={({ isActive }) => isActive ? 'active' : ''}>
          📋 Рейсы
        </NavLink>

        <span className="sidebar-section">Справочники</span>
        <NavLink to="/locations" className={({ isActive }) => isActive ? 'active' : ''}>
          📍 Места лова
        </NavLink>
        <NavLink to="/species" className={({ isActive }) => isActive ? 'active' : ''}>
          🐟 Виды рыб
        </NavLink>

        <span className="sidebar-section">Аналитика</span>
        <NavLink to="/reports" className={({ isActive }) => isActive ? 'active' : ''}>
          📈 Отчёты
        </NavLink>

        <span className="sidebar-section">Профиль</span>
        <NavLink to="/settings" className={({ isActive }) => isActive ? 'active' : ''}>
          ⚙️ Настройки
        </NavLink>

        {user.role === 'admin' && (
          <>
            <span className="sidebar-section">Администрирование</span>
            <NavLink to="/captains" className={({ isActive }) => isActive ? 'active' : ''}>
              👤 Пользователи
            </NavLink>
            <NavLink to="/audit" className={({ isActive }) => isActive ? 'active' : ''}>
              🔒 Журнал аудита
            </NavLink>
          </>
        )}
      </nav>
    </aside>
  );
}
