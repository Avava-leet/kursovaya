import React, { useEffect, useState } from 'react';
import { captainApi, reportApi } from '../api/client';
import { Captain, AuthUser } from '../types';

// ===== CAPTAINS =====
interface CaptainsProps { user: AuthUser; }

export function CaptainsPage({ user }: CaptainsProps) {
  const [items, setItems] = useState<Captain[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ full_name: '', login: '', password: '', role: 'captain' });
  const [error, setError] = useState('');

  const load = async () => {
    try { const r = await captainApi.getAll(); setItems(r.data); }
    catch { /* handled */ } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim() || !form.login.trim() || !form.password.trim()) {
      setError('Все поля обязательны'); return;
    }
    setError('');
    try {
      await captainApi.create(form);
      setShowModal(false);
      setForm({ full_name: '', login: '', password: '', role: 'captain' });
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg || 'Ошибка создания');
    }
  };

  const handleDelete = async (c: Captain) => {
    if (c.id === user.id) { alert('Нельзя удалить собственную учётную запись'); return; }
    if (!window.confirm(`Удалить пользователя «${c.full_name}»?`)) return;
    try { await captainApi.delete(c.id); load(); }
    catch { alert('Ошибка удаления'); }
  };

  if (loading) return <div className="loading">Загрузка...</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Пользователи системы</h2>
        <button className="btn btn-primary" onClick={() => { setError(''); setShowModal(true); }}>+ Добавить</button>
      </div>

      <div className="table-container">
        <table>
          <thead><tr><th>ФИО</th><th>Логин</th><th>Роль</th><th>Дата регистрации</th><th>Действия</th></tr></thead>
          <tbody>
            {items.map(c => (
              <tr key={c.id}>
                <td>{c.full_name}</td>
                <td><code>{c.login}</code></td>
                <td><span className={`badge ${c.role === 'admin' ? 'badge-flagship' : 'badge-active'}`}>{c.role === 'admin' ? 'Администратор' : 'Капитан'}</span></td>
                <td>{c.created_at ? new Date(c.created_at).toLocaleDateString('ru') : '—'}</td>
                <td>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c)} disabled={c.id === user.id}>Удалить</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">Новый пользователь</div>
            {error && <div className="alert alert-error">{error}</div>}
            <form onSubmit={handleSave}>
              <div className="form-group"><label>ФИО *</label><input className="form-control" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} tabIndex={1} /></div>
              <div className="form-row">
                <div className="form-group"><label>Логин *</label><input className="form-control" value={form.login} onChange={e => setForm({ ...form, login: e.target.value })} tabIndex={2} /></div>
                <div className="form-group"><label>Пароль *</label><input className="form-control" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} tabIndex={3} /></div>
              </div>
              <div className="form-group">
                <label>Роль</label>
                <select className="form-control" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} tabIndex={4}>
                  <option value="captain">Капитан</option>
                  <option value="admin">Администратор</option>
                </select>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)} tabIndex={6}>Отмена</button>
                <button type="submit" className="btn btn-primary" tabIndex={5}>Создать</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ===== AUDIT LOG =====
interface AuditProps { user: AuthUser; }

interface AuditEntry {
  id: number;
  user_login: string;
  action: string;
  entity_type: string | null;
  entity_id: number | null;
  details: string | null;
  ip_address: string | null;
  created_at: string;
}

export function AuditPage({ user }: AuditProps) {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user.role !== 'admin') return;
    reportApi.auditLog()
      .then(r => setEntries(r.data))
      .catch(() => { /* handled */ })
      .finally(() => setLoading(false));
  }, [user.role]);

  if (user.role !== 'admin') return <div className="alert alert-error">Доступ запрещён</div>;
  if (loading) return <div className="loading">Загрузка...</div>;

  return (
    <div>
      <div className="page-header"><h2>Журнал аудита</h2></div>
      <div className="alert alert-info">Журнал ведётся в соответствии с ГОСТ Р ИСО/МЭК 27001-2012, приложение A.12.4.</div>
      <div className="table-container">
        <table>
          <thead><tr><th>Дата/время</th><th>Пользователь</th><th>Действие</th><th>Объект</th><th>Подробности</th><th>IP</th></tr></thead>
          <tbody>
            {entries.length === 0 ? <tr><td colSpan={6}><div className="empty-state"><p>Записей нет</p></div></td></tr>
              : entries.map(e => (
                <tr key={e.id}>
                  <td className="text-muted" style={{ whiteSpace: 'nowrap' }}>{new Date(e.created_at).toLocaleString('ru')}</td>
                  <td><code>{e.user_login}</code></td>
                  <td>{e.action}</td>
                  <td className="text-muted">{e.entity_type ? `${e.entity_type}${e.entity_id ? ` #${e.entity_id}` : ''}` : '—'}</td>
                  <td className="text-muted">{e.details || '—'}</td>
                  <td className="text-muted">{e.ip_address || '—'}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
