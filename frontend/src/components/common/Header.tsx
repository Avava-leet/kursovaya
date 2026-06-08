import React from 'react';
import { AuthUser } from '../../types';

interface Props {
  user: AuthUser;
  onLogout: () => void;
}

const ROLE_LABELS: Record<string, string> = {
  admin: 'Администратор',
  captain: 'Капитан',
};

export default function Header({ user, onLogout }: Props) {
  return (
    <header className="header">
      <span className="header-title">⚓ Рыболовная Фирма — Управление флотилией</span>
      <div className="header-right">
        <span className="header-user">
          {user.full_name} ({ROLE_LABELS[user.role] || user.role})
        </span>
        <button className="btn-logout" onClick={onLogout}>Выйти</button>
      </div>
    </header>
  );
}
