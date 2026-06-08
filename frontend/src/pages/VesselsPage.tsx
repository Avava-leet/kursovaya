import React, { useEffect, useState } from 'react';
import { vesselApi } from '../api/client';
import { Vessel, AuthUser } from '../types';

const TYPE_LABELS: Record<string, string> = {
  ordinary: 'Обычный',
  refrigerated: 'Морозильный',
  flagship: 'Флагман',
};

const TYPE_BADGE_CLASS: Record<string, string> = {
  ordinary: 'badge-ordinary',
  refrigerated: 'badge-refrigerated',
  flagship: 'badge-flagship',
};

interface Props { user: AuthUser; }

const emptyForm = { name: '', vessel_type: 'ordinary', displacement: '', built_date: '' };

export default function VesselsPage({ user }: Props) {
  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editVessel, setEditVessel] = useState<Vessel | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await vesselApi.getAll();
      setVessels(res.data);
    } catch { /* handled by interceptor */ }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditVessel(null); setForm(emptyForm); setError(''); setShowModal(true); };
  const openEdit = (v: Vessel) => {
    setEditVessel(v);
    setForm({ name: v.name, vessel_type: v.vessel_type, displacement: String(v.displacement), built_date: v.built_date.slice(0, 10) });
    setError(''); setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.displacement || !form.built_date) {
      setError('Заполните все обязательные поля'); return;
    }
    if (isNaN(Number(form.displacement)) || Number(form.displacement) <= 0) {
      setError('Водоизмещение должно быть положительным числом'); return;
    }
    setSaving(true); setError('');
    try {
      const payload = { ...form, displacement: Number(form.displacement) };
      if (editVessel) { await vesselApi.update(editVessel.id, payload); }
      else { await vesselApi.create(payload); }
      setShowModal(false);
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg || 'Ошибка сохранения');
    } finally { setSaving(false); }
  };

  const handleDelete = async (v: Vessel) => {
    if (!window.confirm(`Удалить судно «${v.name}»? Это также удалит все связанные рейсы.`)) return;
    try {
      await vesselApi.delete(v.id);
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      alert(msg || 'Ошибка удаления');
    }
  };

  if (loading) return <div className="loading">Загрузка...</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Суда флотилии</h2>
        {user.role === 'admin' && (
          <button className="btn btn-primary" onClick={openCreate}>+ Добавить судно</button>
        )}
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Название</th>
              <th>Тип</th>
              <th>Водоизмещение (т)</th>
              <th>Год постройки</th>
              {user.role === 'admin' && <th>Действия</th>}
            </tr>
          </thead>
          <tbody>
            {vessels.length === 0 ? (
              <tr><td colSpan={5}><div className="empty-state"><p>Суда не найдены</p></div></td></tr>
            ) : vessels.map(v => (
              <tr key={v.id}>
                <td><strong>{v.name}</strong></td>
                <td><span className={`badge ${TYPE_BADGE_CLASS[v.vessel_type]}`}>{TYPE_LABELS[v.vessel_type]}</span></td>
                <td>{Number(v.displacement).toLocaleString('ru')}</td>
                <td>{new Date(v.built_date).getFullYear()}</td>
                {user.role === 'admin' && (
                  <td>
                    <div className="table-actions">
                      <button className="btn btn-secondary btn-sm" onClick={() => openEdit(v)}>Изменить</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(v)}>Удалить</button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">{editVessel ? 'Редактировать судно' : 'Новое судно'}</div>
            {error && <div className="alert alert-error">{error}</div>}
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Название *</label>
                <input className="form-control" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} tabIndex={1} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Тип судна *</label>
                  <select className="form-control" value={form.vessel_type} onChange={e => setForm({ ...form, vessel_type: e.target.value })} tabIndex={2}>
                    <option value="ordinary">Обычный траулер</option>
                    <option value="refrigerated">Морозильный траулер</option>
                    <option value="flagship">Флагман</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Водоизмещение (т) *</label>
                  <input className="form-control" type="number" step="0.01" min="0" value={form.displacement} onChange={e => setForm({ ...form, displacement: e.target.value })} tabIndex={3} />
                </div>
              </div>
              <div className="form-group">
                <label>Дата постройки *</label>
                <input className="form-control" type="date" value={form.built_date} onChange={e => setForm({ ...form, built_date: e.target.value })} tabIndex={4} />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)} tabIndex={6}>Отмена</button>
                <button type="submit" className="btn btn-primary" disabled={saving} tabIndex={5}>{saving ? 'Сохранение...' : 'Сохранить'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
