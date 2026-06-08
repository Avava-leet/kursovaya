import React, { useEffect, useState } from 'react';
import { reportApi } from '../api/client';
import { voyageApi } from '../api/client';
import { vesselApi } from '../api/client';

interface Summary {
  total_vessels: number;
  active_voyages: number;
  completed_voyages: number;
  total_catch_kg: number;
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<Summary>({ total_vessels: 0, active_voyages: 0, completed_voyages: 0, total_catch_kg: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [vessels, voyages, vesselSummary] = await Promise.all([
          vesselApi.getAll(),
          voyageApi.getAll(),
          reportApi.vesselSummary(),
        ]);
        const voys = voyages.data as { status: string; total_catch_kg: number }[];
        const totalCatch = (vesselSummary.data as { total_catch_kg: string }[])
          .reduce((acc, r) => acc + parseFloat(r.total_catch_kg || '0'), 0);

        setSummary({
          total_vessels: vessels.data.length,
          active_voyages: voys.filter(v => v.status === 'active').length,
          completed_voyages: voys.filter(v => v.status === 'completed').length,
          total_catch_kg: Math.round(totalCatch),
        });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="loading">Загрузка...</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Дашборд</h2>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{summary.total_vessels}</div>
          <div className="stat-label">Судов в флотилии</div>
        </div>
        <div className="stat-card green">
          <div className="stat-value">{summary.active_voyages}</div>
          <div className="stat-label">Активных рейсов</div>
        </div>
        <div className="stat-card blue">
          <div className="stat-value">{summary.completed_voyages}</div>
          <div className="stat-label">Завершённых рейсов</div>
        </div>
        <div className="stat-card orange">
          <div className="stat-value">{summary.total_catch_kg.toLocaleString('ru')} кг</div>
          <div className="stat-label">Общий улов</div>
        </div>
      </div>

      <div className="card">
        <div className="card-title">О системе</div>
        <p style={{ color: '#555', lineHeight: 1.6, fontSize: '0.88rem' }}>
          Информационная система «Рыболовная Фирма» предназначена для учёта выходов судов на лов,
          регистрации уловов по видам рыб и местам лова, а также формирования аналитических отчётов.
          Используйте навигационное меню слева для работы с разделами системы.
        </p>
      </div>
    </div>
  );
}
