import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { voyageApi, locationApi, speciesApi } from '../api/client';
import { Voyage, VoyageLocation, Catch, FishingLocation, FishSpecies, AuthUser } from '../types';

interface Props { user: AuthUser; }

export default function VoyageDetailPage({ user }: Props) {
  const { id } = useParams<{ id: string }>();
  const voyageId = Number(id);

  const [voyage, setVoyage] = useState<Voyage | null>(null);
  const [locations, setLocations] = useState<VoyageLocation[]>([]);
  const [catches, setCatches] = useState<Catch[]>([]);
  const [allLocations, setAllLocations] = useState<FishingLocation[]>([]);
  const [allSpecies, setAllSpecies] = useState<FishSpecies[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'locations' | 'catches'>('locations');

  // Location form
  const [showLocForm, setShowLocForm] = useState(false);
  const [locForm, setLocForm] = useState({ location_id: '', arrival_date: '', departure_date: '' });
  const [locError, setLocError] = useState('');

  // Catch form
  const [showCatchForm, setShowCatchForm] = useState(false);
  const [catchForm, setCatchForm] = useState({ voyage_location_id: '', species_id: '', weight_kg: '', catch_date: '' });
  const [catchError, setCatchError] = useState('');

  const load = useCallback(async () => {
    try {
      const [v, locs, cs, allLocs, allSp] = await Promise.all([
        voyageApi.getById(voyageId),
        voyageApi.getLocations(voyageId),
        voyageApi.getCatches(voyageId),
        locationApi.getAll(),
        speciesApi.getAll(),
      ]);
      setVoyage(v.data);
      setLocations(locs.data);
      setCatches(cs.data);
      setAllLocations(allLocs.data);
      setAllSpecies(allSp.data);
    } catch { /* handled */ }
    finally { setLoading(false); }
  }, [voyageId]);

  useEffect(() => { load(); }, [load]);

  const addLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!locForm.location_id || !locForm.arrival_date) { setLocError('Место и дата прибытия обязательны'); return; }
    setLocError('');
    try {
      await voyageApi.addLocation(voyageId, { location_id: Number(locForm.location_id), arrival_date: locForm.arrival_date, departure_date: locForm.departure_date || undefined });
      setLocForm({ location_id: '', arrival_date: '', departure_date: '' });
      setShowLocForm(false);
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setLocError(msg || 'Ошибка добавления');
    }
  };

  const removeLocation = async (locId: number) => {
    if (!window.confirm('Удалить запись о посещении места лова?')) return;
    try { await voyageApi.deleteLocation(locId); load(); }
    catch { alert('Ошибка удаления'); }
  };

  const addCatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catchForm.species_id || !catchForm.weight_kg || !catchForm.catch_date) { setCatchError('Вид, вес и дата обязательны'); return; }
    if (Number(catchForm.weight_kg) <= 0) { setCatchError('Вес должен быть больше нуля'); return; }
    setCatchError('');
    try {
      await voyageApi.addCatch(voyageId, { voyage_location_id: catchForm.voyage_location_id ? Number(catchForm.voyage_location_id) : undefined, species_id: Number(catchForm.species_id), weight_kg: Number(catchForm.weight_kg), catch_date: catchForm.catch_date });
      setCatchForm({ voyage_location_id: '', species_id: '', weight_kg: '', catch_date: '' });
      setShowCatchForm(false);
      load();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setCatchError(msg || 'Ошибка добавления улова');
    }
  };

  const removeCatch = async (catchId: number) => {
    if (!window.confirm('Удалить запись об улове?')) return;
    try { await voyageApi.deleteCatch(catchId); load(); }
    catch { alert('Ошибка удаления'); }
  };

  if (loading) return <div className="loading">Загрузка...</div>;
  if (!voyage) return <div className="alert alert-error">Рейс не найден</div>;

  const totalCatch = catches.reduce((s, c) => s + Number(c.weight_kg), 0);

  return (
    <div>
      <div className="page-header">
        <h2>Рейс {voyage.voyage_code}</h2>
        <Link to="/voyages" className="btn btn-secondary">← Назад к рейсам</Link>
      </div>

      <div className="card">
        <div className="card-title">Сводка</div>
        <div className="form-row" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <div><span className="text-muted">Судно:</span><br /><strong>{voyage.vessel_name}</strong></div>
          <div><span className="text-muted">Капитан:</span><br /><strong>{voyage.captain_name}</strong></div>
          <div><span className="text-muted">Статус:</span><br /><span className={`badge badge-${voyage.status}`}>{voyage.status === 'active' ? 'Активен' : 'Завершён'}</span></div>
          <div><span className="text-muted">Выход:</span><br /><strong>{new Date(voyage.departure_date).toLocaleDateString('ru')}</strong></div>
          <div><span className="text-muted">Возврат:</span><br /><strong>{voyage.return_date ? new Date(voyage.return_date).toLocaleDateString('ru') : '—'}</strong></div>
          <div><span className="text-muted">Итого улов:</span><br /><strong>{Number(voyage.total_catch_kg).toLocaleString('ru')} кг</strong></div>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab-btn${activeTab === 'locations' ? ' active' : ''}`} onClick={() => setActiveTab('locations')}>Места лова ({locations.length})</button>
        <button className={`tab-btn${activeTab === 'catches' ? ' active' : ''}`} onClick={() => setActiveTab('catches')}>Уловы ({catches.length})</button>
      </div>

      {activeTab === 'locations' && (
        <div>
          <div className="flex-gap mb-16">
            <button className="btn btn-success btn-sm" onClick={() => { setShowLocForm(true); setLocError(''); }}>+ Добавить место</button>
          </div>

          {showLocForm && (
            <div className="card">
              {locError && <div className="alert alert-error">{locError}</div>}
              <form onSubmit={addLocation}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Место лова *</label>
                    <select className="form-control" value={locForm.location_id} onChange={e => setLocForm({ ...locForm, location_id: e.target.value })} tabIndex={1}>
                      <option value="">— выберите —</option>
                      {allLocations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Дата прибытия *</label>
                    <input className="form-control" type="date" value={locForm.arrival_date} onChange={e => setLocForm({ ...locForm, arrival_date: e.target.value })} tabIndex={2} />
                  </div>
                  <div className="form-group">
                    <label>Дата отплытия</label>
                    <input className="form-control" type="date" value={locForm.departure_date} onChange={e => setLocForm({ ...locForm, departure_date: e.target.value })} tabIndex={3} />
                  </div>
                </div>
                <div className="flex-gap">
                  <button type="submit" className="btn btn-primary btn-sm">Добавить</button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowLocForm(false)}>Отмена</button>
                </div>
              </form>
            </div>
          )}

          <div className="table-container">
            <table>
              <thead><tr><th>Место</th><th>Прибытие</th><th>Отплытие</th><th>Действия</th></tr></thead>
              <tbody>
                {locations.length === 0 ? <tr><td colSpan={4}><div className="empty-state"><p>Места лова не добавлены</p></div></td></tr>
                  : locations.map(l => (
                    <tr key={l.id}>
                      <td>{l.location_name}</td>
                      <td>{new Date(l.arrival_date).toLocaleDateString('ru')}</td>
                      <td>{l.departure_date ? new Date(l.departure_date).toLocaleDateString('ru') : '—'}</td>
                      <td><button className="btn btn-danger btn-sm" onClick={() => removeLocation(l.id)}>Удалить</button></td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'catches' && (
        <div>
          <div className="flex-gap mb-16">
            <span className="text-muted">Итого: {totalCatch.toLocaleString('ru')} кг</span>
            <button className="btn btn-success btn-sm" onClick={() => { setShowCatchForm(true); setCatchError(''); }}>+ Добавить улов</button>
          </div>

          {showCatchForm && (
            <div className="card">
              {catchError && <div className="alert alert-error">{catchError}</div>}
              <form onSubmit={addCatch}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Место лова</label>
                    <select className="form-control" value={catchForm.voyage_location_id} onChange={e => setCatchForm({ ...catchForm, voyage_location_id: e.target.value })} tabIndex={1}>
                      <option value="">— не указано —</option>
                      {locations.map(l => <option key={l.id} value={l.id}>{l.location_name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Вид рыбы *</label>
                    <select className="form-control" value={catchForm.species_id} onChange={e => setCatchForm({ ...catchForm, species_id: e.target.value })} tabIndex={2}>
                      <option value="">— выберите —</option>
                      {allSpecies.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Вес (кг) *</label>
                    <input className="form-control" type="number" step="0.01" min="0.01" value={catchForm.weight_kg} onChange={e => setCatchForm({ ...catchForm, weight_kg: e.target.value })} tabIndex={3} />
                  </div>
                  <div className="form-group">
                    <label>Дата *</label>
                    <input className="form-control" type="date" value={catchForm.catch_date} onChange={e => setCatchForm({ ...catchForm, catch_date: e.target.value })} tabIndex={4} />
                  </div>
                </div>
                <div className="flex-gap">
                  <button type="submit" className="btn btn-primary btn-sm">Добавить</button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowCatchForm(false)}>Отмена</button>
                </div>
              </form>
            </div>
          )}

          <div className="table-container">
            <table>
              <thead><tr><th>Вид рыбы</th><th>Место лова</th><th>Дата</th><th>Вес (кг)</th><th>Действия</th></tr></thead>
              <tbody>
                {catches.length === 0 ? <tr><td colSpan={5}><div className="empty-state"><p>Уловы не зафиксированы</p></div></td></tr>
                  : catches.map(c => (
                    <tr key={c.id}>
                      <td>{c.species_name}</td>
                      <td>{c.location_name || <span className="text-muted">—</span>}</td>
                      <td>{new Date(c.catch_date).toLocaleDateString('ru')}</td>
                      <td>{Number(c.weight_kg).toLocaleString('ru')}</td>
                      <td><button className="btn btn-danger btn-sm" onClick={() => removeCatch(c.id)}>Удалить</button></td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
