import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/global.css';

// Применяем сохранённые настройки интерфейса при загрузке (ГОСТ Р ИСО 9241-110, принцип индивидуализации)
const savedTheme = localStorage.getItem('theme');
const savedFontSize = localStorage.getItem('fontSize');
const THEME_COLORS: Record<string, string> = { blue: '#1b3a5c', green: '#1b4a2c', teal: '#0d3b3b' };
const FONT_SIZES: Record<string, string> = { small: '13px', normal: '14px', large: '15px' };

if (savedTheme && THEME_COLORS[savedTheme]) {
  document.documentElement.style.setProperty('--color-primary', THEME_COLORS[savedTheme]);
}
if (savedFontSize && FONT_SIZES[savedFontSize]) {
  document.body.style.fontSize = FONT_SIZES[savedFontSize];
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
