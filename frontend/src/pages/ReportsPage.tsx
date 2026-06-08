import React, { useEffect, useState } from 'react';
import { reportApi, locationApi } from '../api/client';
import { FishingLocation } from '../types';

interface VesselSummaryRow { name: string; vessel_type: string; total_catch_kg: string; }

export default function ReportsPage() {
  const [vesselSummary, setVesselSummary] = useState<VesselSummaryRow[]>([]);
  const [topPollock, setTopPollock] = useState<{ vessel_name: string; pollock_kg: string } | null>(null);
  const [bestLoc, setBestLoc] = useState<{ location_name: string; total_kg: string } | null>(null);
  const [topVessel, setTopVessel] = useState<{ vessel_name: string; total_kg: string } | null>(null);
  const [bestDate, setBestDate] = useState<{ location_name: string; catch_date: string; day_total_kg: string } | null>(null);
  const [locations, setLocations] = useState<FishingLocation[]>([]);
  const [selectedLoc, setSelectedLoc] = useState('');
  const [busiestDay, setBusiestDay] = useState<{ arrival_date: string; vessel_count: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [vs, tp, bl, tv, bd, locs] = await Promise.all([
          reportApi.vesselSummary(),
          reportApi.topPollockVessel(),
          reportApi.bestLocation(),
          reportApi.topVessel(),
          reportApi.bestLocationDate(),
          locationApi.getAll(),
        ]);
        setVesselSummary(vs.data);
        setTopPollock(tp.data);
        setBestLoc(bl.data);
        setTopVessel(tv.data);
        setBestDate(bd.data);
        setLocations(locs.data);
      } catch { /* handled */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const lookupBusiestDay = async () => {
    if (!selectedLoc) return;
    try {
      const r = await reportApi.busiestDay(Number(selectedLoc));
      setBusiestDay(r.data);
    } catch { alert('Ошибка запроса'); }
  };

  const TYPE_LABELS: Record<string, string> = { ordinary: 'Обычный', refrigerated: 'Морозильный', flagship: 'Флагман' };

  if (loading) return <div className="loading">Загрузка...</div>;

  return (
    <div>
      <div className="page-header"><h2>Аналитические отчёты</h2></div>

      <div className="report-grid" style={{ marginBottom: 20 }}>
        <div className="report-card">
          <h3>🏆 Судно с макс. уловом минтая</h3>
          {topPollock ? <>
            <div className="report-value">{topPollock.vessel_name}</div>
            <div className="report-sub">{Number(topPollock.pollock_kg).toLocaleString('ru')} кг</div>
          </> : <div className="text-muted">Нет данных</div>}
        </div>
        <div className="report-card">
          <h3>📍 Самое удачное место лова</h3>
          {bestLoc ? <>
            <div className="report-value">{bestLoc.location_name}</div>
            <div className="report-sub">{Number(bestLoc.total_kg).toLocaleString('ru')} кг суммарно</div>
          </> : <div className="text-muted">Нет данных</div>}
        </div>
        <div className="report-card">
          <h3>🚢 Судно с максимальным уловом</h3>
          {topVessel ? <>
            <div className="report-value">{topVessel.vessel_name}</div>
            <div className="report-sub">{Number(topVessel.total_kg).toLocaleString('ru')} кг</div>
          </> : <div className="text-muted">Нет данных</div>}
        </div>
        <div className="report-card">
          <h3>📅 Лучший день на месте лова</h3>
          {bestDate ? <>
            <div className="report-value">{bestDate.location_name}</div>
            <div className="report-sub">{new Date(bestDate.catch_date).toLocaleDateString('ru')} — {Number(bestDate.day_total_kg).toLocaleString('ru')} кг</div>
          </> : <div className="text-muted">Нет данных</div>}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title">Наиболее оживлённый день на месте лова</div>
        <div className="flex-gap">
          <select className="form-control" style={{ maxWidth: 300 }} value={selectedLoc} onChange={e => setSelectedLoc(e.target.value)}>
            <option value="">— выберите место —</option>
            {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          <button className="btn btn-primary" onClick={lookupBusiestDay} disabled={!selectedLoc}>Найти</button>
        </div>
        {busiestDay && (
          <div className="alert alert-info mt-10">
            Максимальное количество судов: <strong>{busiestDay.vessel_count}</strong> — {new Date(busiestDay.arrival_date).toLocaleDateString('ru')}
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-title">Суда и общий улов</div>
        <div className="table-container">
          <table>
            <thead><tr><th>Судно</th><th>Тип</th><th>Общий улов (кг)</th></tr></thead>
            <tbody>
              {vesselSummary.map((v, i) => (
                <tr key={i}>
                  <td><strong>{v.name}</strong></td>
                  <td>{TYPE_LABELS[v.vessel_type] || v.vessel_type}</td>
                  <td>{Number(v.total_catch_kg).toLocaleString('ru')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
