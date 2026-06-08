import React, { useState } from 'react';
import { AuthUser } from '../types';

interface Props {
  onLogin: (login: string, password: string) => Promise<AuthUser>;
}

export default function LoginPage({ onLogin }: Props) {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!login.trim() || !password.trim()) {
      setError('Введите логин и пароль');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await onLogin(login, password);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg || 'Ошибка входа. Проверьте данные.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-box">
        <div className="login-logo">
          <h1>⚓ Рыболовная Фирма</h1>
          <p>Система управления флотилией</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="login-input">Логин</label>
            <input
              id="login-input"
              type="text"
              className={`form-control${error ? ' is-invalid' : ''}`}
              value={login}
              onChange={e => setLogin(e.target.value)}
              autoComplete="username"
              tabIndex={1}
            />
          </div>
          <div className="form-group">
            <label htmlFor="password-input">Пароль</label>
            <input
              id="password-input"
              type="password"
              className={`form-control${error ? ' is-invalid' : ''}`}
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
              tabIndex={2}
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
            disabled={loading}
            tabIndex={3}
          >
            {loading ? 'Вход...' : 'Войти'}
          </button>
        </form>
      </div>
    </div>
  );
}
