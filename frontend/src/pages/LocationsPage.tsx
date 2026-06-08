// LocationsPage
import React, { useEffect, useState } from 'react';
import { locationApi } from '../api/client';
import { FishingLocation, AuthUser } from '../types';

interface Props { user: AuthUser; }

export function LocationsPage({ user }: Props) {
  const [items, setItems] = useState<FishingLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [edit, setEdit] = useState<FishingLocation | null>(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [error, setError] = useState('');

  const load = async () => {
    try { const r = await locationApi.getAll(); setItems(r.data); }
    catch { /* handled */ } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => { setEdit(null); setForm({ name: '', description: '' }); setError(''); setShowModal(true); };
  const openEdit = (i: FishingLocation) => { setEdit(i); setForm({ name: i.name, description: i.description || '' }); setError(''); setShowModal(true); };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Название обязательно'); return; }
    try {
      if (edit) await locationApi.update(edit.id, form);
      else await locationApi.create(form);
      setShowModal(false); load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg || 'Ошибка сохранения');
    }
  };

  const handleDelete = async (i: FishingLocation) => {
    if (!window.confirm(`Удалить место «${i.name}»?`)) return;
    try { await locationApi.delete(i.id); load(); }
    catch { alert('Ошибка удаления'); }
  };

  if (loading) return <div className="loading">Загрузка...</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Места лова</h2>
        {user.role === 'admin' && <button className="btn btn-primary" onClick={openCreate}>+ Добавить</button>}
      </div>
      <div className="table-container">
        <table>
          <thead><tr><th>Название</th><th>Описание</th>{user.role === 'admin' && <th>Действия</th>}</tr></thead>
          <tbody>
            {items.length === 0 ? <tr><td colSpan={3}><div className="empty-state"><p>Нет данных</p></div></td></tr>
              : items.map(i => (
                <tr key={i.id}>
                  <td><strong>{i.name}</strong></td>
                  <td className="text-muted">{i.description || '—'}</td>
                  {user.role === 'admin' && (
                    <td>
                      <div className="table-actions">
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(i)}>Изменить</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(i)}>Удалить</button>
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
            <div className="modal-title">{edit ? 'Редактировать место' : 'Новое место лова'}</div>
            {error && <div className="alert alert-error">{error}</div>}
            <form onSubmit={handleSave}>
              <div className="form-group"><label>Название *</label><input className="form-control" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} tabIndex={1} /></div>
              <div className="form-group"><label>Описание</label><textarea className="form-control" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} tabIndex={2} /></div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)} tabIndex={4}>Отмена</button>
                <button type="submit" className="btn btn-primary" tabIndex={3}>Сохранить</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
