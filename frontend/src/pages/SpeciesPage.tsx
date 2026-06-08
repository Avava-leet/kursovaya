import React, { useEffect, useState } from 'react';
import { speciesApi } from '../api/client';
import { FishSpecies, AuthUser } from '../types';

interface Props { user: AuthUser; }

export default function SpeciesPage({ user }: Props) {
  const [items, setItems] = useState<FishSpecies[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try { const r = await speciesApi.getAll(); setItems(r.data); }
    catch { /* handled */ } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('Введите название вида'); return; }
    setError('');
    try {
      await speciesApi.create(name.trim());
      setName(''); load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setError(msg || 'Ошибка добавления');
    }
  };

  const handleDelete = async (s: FishSpecies) => {
    if (!window.confirm(`Удалить вид «${s.name}»?`)) return;
    try { await speciesApi.delete(s.id); load(); }
    catch { alert('Ошибка удаления'); }
  };

  if (loading) return <div className="loading">Загрузка...</div>;

  return (
    <div>
      <div className="page-header"><h2>Виды рыб</h2></div>

      {user.role === 'admin' && (
        <div className="card">
          <div className="card-title">Добавить вид</div>
          {error && <div className="alert alert-error">{error}</div>}
          <form onSubmit={handleAdd} style={{ display: 'flex', gap: 10 }}>
            <input className="form-control flex-1" placeholder="Название вида (напр. Минтай)" value={name} onChange={e => setName(e.target.value)} tabIndex={1} />
            <button type="submit" className="btn btn-primary" tabIndex={2}>Добавить</button>
          </form>
        </div>
      )}

      <div className="table-container">
        <table>
          <thead><tr><th>Вид рыбы</th>{user.role === 'admin' && <th>Действия</th>}</tr></thead>
          <tbody>
            {items.length === 0 ? <tr><td colSpan={2}><div className="empty-state"><p>Нет данных</p></div></td></tr>
              : items.map(s => (
                <tr key={s.id}>
                  <td>🐟 {s.name}</td>
                  {user.role === 'admin' && <td><button className="btn btn-danger btn-sm" onClick={() => handleDelete(s)}>Удалить</button></td>}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
