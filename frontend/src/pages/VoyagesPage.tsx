import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { voyageApi, vesselApi, captainApi } from '../api/client';
import { Voyage, Vessel, Captain, AuthUser } from '../types';

interface Props { user: AuthUser; }

const emptyForm = { voyage_code: '', vessel_id: '', captain_id: '', departure_date: '', return_date: '' };

function generateCode(): string {
  const now = new Date();
  return `VY-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${Math.floor(Math.random() * 900 + 100)}`;
}

export default function VoyagesPage({ user }: Props) {
  const [voyages, setVoyages] = useState<Voyage[]>([]);
  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [captains, setCaptains] = useState<Captain[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ ...emptyForm, voyage_code: generateCode() });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  const load = useCallback(async () => {
    try {
      const [v, vs, cs] = await Promise.all([voyageApi.getAll(), vesselApi.getAll(), captainApi.getAll()]);
      setVoyages(v.data);
      setVessels(vs.data);
      setCaptains(cs.data);
    } catch { /* handled */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setForm({ ...emptyForm, voyage_code: generateCode() }); setError(''); setShowModal(true); };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.voyage_code.trim() || !form.vessel_id || !form.captain_id || !form.departure_date) {
      setError('Заполните все обязательные поля'); return;
    }
    setSaving(true); setError('');
    try {
      await voyageApi.create({ ...form, vessel_id: Number(form.vessel_id), captain_id: Number(form.captain_id), return_date: form.return_date || undefined });
      setShowModal(false); load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg || 'Ошибка создания рейса');
    } finally { setSaving(false); }
  };

  const handleDelete = async (v: Voyage) => {
    if (!window.confirm(`Удалить рейс ${v.voyage_code}? Все уловы и записи мест лова будут удалены.`)) return;
    try { await voyageApi.delete(v.id); load(); }
    catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      alert(msg || 'Ошибка удаления');
    }
  };

  const filtered = voyages.filter(v => filter === 'all' || v.status === filter);

  if (loading) return <div className="loading">Загрузка...</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Рейсы</h2>
        <button className="btn btn-primary" onClick={openCreate}>+ Новый рейс</button>
      </div>

      <div className="tabs">
        {(['all', 'active', 'completed'] as const).map(f => (
          <button key={f} className={`tab-btn${filter === f ? ' active' : ''}`} onClick={() => setFilter(f)}>
            {{ all: 'Все', active: 'Активные', completed: 'Завершённые' }[f]}
          </button>
        ))}
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Код рейса</th>
              <th>Судно</th>
              <th>Капитан</th>
              <th>Выход</th>
              <th>Возврат</th>
              <th>Статус</th>
              <th>Улов (кг)</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={8}><div className="empty-state"><p>Рейсов не найдено</p></div></td></tr>
            ) : filtered.map(v => (
              <tr key={v.id}>
                <td><strong>{v.voyage_code}</strong></td>
                <td>{v.vessel_name}</td>
                <td>{v.captain_name}</td>
                <td>{new Date(v.departure_date).toLocaleDateString('ru')}</td>
                <td>{v.return_date ? new Date(v.return_date).toLocaleDateString('ru') : <span className="text-muted">в море</span>}</td>
                <td><span className={`badge badge-${v.status}`}>{v.status === 'active' ? 'Активен' : 'Завершён'}</span></td>
                <td>{Number(v.total_catch_kg).toLocaleString('ru')}</td>
                <td>
                  <div className="table-actions">
                    <Link to={`/voyages/${v.id}`} className="btn btn-secondary btn-sm">Подробнее</Link>
                    {user.role === 'admin' && (
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(v)}>Удалить</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">Новый рейс</div>
            {error && <div className="alert alert-error">{error}</div>}
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Код рейса *</label>
                <input className="form-control" value={form.voyage_code} onChange={e => setForm({ ...form, voyage_code: e.target.value })} tabIndex={1} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Судно *</label>
                  <select className="form-control" value={form.vessel_id} onChange={e => setForm({ ...form, vessel_id: e.target.value })} tabIndex={2}>
                    <option value="">— выберите —</option>
                    {vessels.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Капитан *</label>
                  <select className="form-control" value={form.captain_id} onChange={e => setForm({ ...form, captain_id: e.target.value })} tabIndex={3}>
                    <option value="">— выберите —</option>
                    {captains.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Дата выхода *</label>
                  <input className="form-control" type="date" value={form.departure_date} onChange={e => setForm({ ...form, departure_date: e.target.value })} tabIndex={4} />
                </div>
                <div className="form-group">
                  <label>Дата возврата <span className="text-muted">(макс. 15 дней)</span></label>
                  <input className="form-control" type="date" value={form.return_date} onChange={e => setForm({ ...form, return_date: e.target.value })} tabIndex={5} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)} tabIndex={7}>Отмена</button>
                <button type="submit" className="btn btn-primary" disabled={saving} tabIndex={6}>{saving ? 'Создание...' : 'Создать'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
