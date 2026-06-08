import React, { useState, useEffect } from 'react';
import { AuthUser } from '../types';

interface Props { user: AuthUser; }

// Типы тем оформления (принцип индивидуализации — ГОСТ Р ИСО 9241-110, п. 6)
type ThemeColor = 'blue' | 'green' | 'teal';
type FontSize = 'small' | 'normal' | 'large';

const THEME_COLORS: Record<ThemeColor, string> = {
  blue:  '#1b3a5c',
  green: '#1b4a2c',
  teal:  '#0d3b3b',
};

const FONT_SIZES: Record<FontSize, string> = {
  small:  '13px',
  normal: '14px',
  large:  '15px',
};

export default function UserSettingsPage({ user }: Props) {
  const [theme, setTheme]     = useState<ThemeColor>((localStorage.getItem('theme') as ThemeColor) || 'blue');
  const [fontSize, setFontSize] = useState<FontSize>((localStorage.getItem('fontSize') as FontSize) || 'normal');
  const [saved, setSaved]     = useState(false);

  // Применяем тему немедленно при изменении
  useEffect(() => {
    document.documentElement.style.setProperty('--color-primary', THEME_COLORS[theme]);
    document.body.style.fontSize = FONT_SIZES[fontSize];
  }, [theme, fontSize]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('theme', theme);
    localStorage.setItem('fontSize', fontSize);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleReset = () => {
    setTheme('blue');
    setFontSize('normal');
    localStorage.removeItem('theme');
    localStorage.removeItem('fontSize');
    document.documentElement.style.setProperty('--color-primary', THEME_COLORS['blue']);
    document.body.style.fontSize = FONT_SIZES['normal'];
  };

  return (
    <div>
      <div className="page-header">
        <h2>Настройки интерфейса</h2>
      </div>

      <div className="card">
        <div className="card-title">Персонализация</div>
        <p className="text-muted" style={{ marginBottom: 16, fontSize: '0.85rem' }}>
          Настройте внешний вид системы под ваши предпочтения. Параметры сохраняются в браузере
          (ГОСТ Р ИСО 9241-110, принцип пригодности к индивидуализации).
        </p>

        {saved && <div className="alert alert-success">Настройки сохранены успешно.</div>}

        <form onSubmit={handleSave}>
          <div className="form-group">
            <label htmlFor="theme-select">Цветовая тема</label>
            <select
              id="theme-select"
              className="form-control"
              style={{ maxWidth: 280 }}
              value={theme}
              onChange={e => setTheme(e.target.value as ThemeColor)}
              tabIndex={1}
            >
              <option value="blue">Синяя (по умолчанию)</option>
              <option value="green">Зелёная</option>
              <option value="teal">Бирюзовая</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="fontsize-select">Размер шрифта</label>
            <select
              id="fontsize-select"
              className="form-control"
              style={{ maxWidth: 280 }}
              value={fontSize}
              onChange={e => setFontSize(e.target.value as FontSize)}
              tabIndex={2}
            >
              <option value="small">Маленький (13px)</option>
              <option value="normal">Обычный (14px)</option>
              <option value="large">Крупный (15px)</option>
            </select>
          </div>

          <div className="flex-gap" style={{ marginTop: 16 }}>
            <button type="submit" className="btn btn-primary" tabIndex={3}>Сохранить</button>
            <button type="button" className="btn btn-secondary" onClick={handleReset} tabIndex={4}>Сбросить к умолчанию</button>
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-title">Информация об аккаунте</div>
        <div style={{ lineHeight: 2, fontSize: '0.88rem' }}>
          <div><span className="text-muted">ФИО:</span> <strong>{user.full_name}</strong></div>
          <div><span className="text-muted">Логин:</span> <code>{user.login}</code></div>
          <div><span className="text-muted">Роль:</span> <span className={`badge ${user.role === 'admin' ? 'badge-flagship' : 'badge-active'}`}>{user.role === 'admin' ? 'Администратор' : 'Капитан'}</span></div>
        </div>
      </div>
    </div>
  );
}
