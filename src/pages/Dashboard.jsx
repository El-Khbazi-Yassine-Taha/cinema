import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { buildDashboardData } from '../services/analytics.js';
import { getAllCollections, resolveRelationLabel } from '../services/dataService.js';
import { ENTITY_CONFIGS, ENTITY_ORDER } from '../data/entityConfigs.js';
import { i18n, t } from '../i18n/index.js';
import { formatCurrency } from '../utils/debounce.js';
import { formatKpiList, getStatusBadgeClass } from '../utils/presentation.js';
import ChartCard from '../components/ChartCard.jsx';

const PERIODS = ['day', 'week', 'month', 'year', 'all'];

export default function Dashboard({ lang, theme, dataVersion }) {
  const [period, setPeriod] = useState('all');
  const [genre, setGenre] = useState('all');

  const model = useMemo(() => {
    void lang;
    void dataVersion;
    return buildDashboardData(getAllCollections(), { period, genre, theme });
  }, [period, genre, theme, lang, dataVersion]);

  const { kpis, charts, recentBookings, entityCounts } = model;
  const kpiCards = formatKpiList(kpis, t('common.currency'));
  const genreOptions = ENTITY_CONFIGS.films.filters[0].options;

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">{t('dashboard.title')}</h1>
          <p className="page-subtitle">{t('dashboard.subtitle')}</p>
        </div>

        <div className="dashboard-filters">
          <div className="period-pills" role="group" aria-label={t('dashboard.periodLabel')}>
            {PERIODS.map((p) => (
              <button key={p} type="button" className={`period-pill${period === p ? ' active' : ''}`} onClick={() => setPeriod(p)}>
                {t(`dashboard.periods.${p}`)}
              </button>
            ))}
          </div>

          <select className="filter-select" aria-label={t('dashboard.categoryLabel')} value={genre} onChange={(e) => setGenre(e.target.value)}>
            <option value="all">{t('dashboard.categoryLabel')}: {t('common.all')}</option>
            {genreOptions.map((g) => (
              <option key={g} value={g}>{i18n.translateValue(g)}</option>
            ))}
          </select>
        </div>
      </header>

      <section className="kpi-ledger" aria-label="KPI">
        {kpiCards.map((card) => (
          <article key={card.key} className={`kpi-cell${card.accent ? ' is-accent' : ''}`}>
            <div className="kpi-label">{card.label}</div>
            <div className="kpi-value">{card.value}</div>
            {card.meta && <div className="kpi-meta">{card.meta}</div>}
          </article>
        ))}
      </section>

      <nav className="index-strip" aria-label={t('dashboard.quickActions')}>
        {ENTITY_ORDER.map((key) => (
          <Link key={key} to={`/entities/${key}`} className="index-chip">
            <span>{t(`nav.${key}`)}</span>
            <span className="mono">({entityCounts[key]})</span>
          </Link>
        ))}
      </nav>

      <section className="chart-grid-asymmetric">
        <div className="col-8"><ChartCard title={t('dashboard.charts.revenueTrend')} config={charts.lineTrendConfig} /></div>
        <div className="col-4"><ChartCard title={t('dashboard.charts.reservationsByStatus')} config={charts.donutStatusConfig} /></div>
        <div className="col-6"><ChartCard title={t('dashboard.charts.revenueByFilm')} config={charts.barRevenueConfig} /></div>
        <div className="col-6"><ChartCard title={t('dashboard.charts.occupancyByScreen')} config={charts.polarOccupancyConfig} /></div>
        <div className="col-4"><ChartCard title={t('dashboard.charts.filmsByGenre')} config={charts.pieGenreConfig} /></div>
        <div className="col-8"><ChartCard title={t('dashboard.charts.ratingVsRevenue')} config={charts.scatterConfig} /></div>
      </section>

      <section className="card">
        <div className="card-header">
          <h3 className="card-title">{t('dashboard.recentBookings')}</h3>
          <Link to="/entities/reservations" className="btn btn-secondary btn-sm">{t('common.view')}</Link>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('fields.code')}</th>
                <th>{t('fields.clientId')}</th>
                <th>{t('fields.seanceId')}</th>
                <th>{t('fields.seats')}</th>
                <th>{t('fields.totalPrice')}</th>
                <th>{t('fields.status')}</th>
              </tr>
            </thead>
            <tbody>
              {recentBookings.map((booking) => (
                <tr key={booking.id}>
                  <td className="cell-primary mono">
                    <Link to={`/entities/reservations/${booking.id}`}>{booking.code}</Link>
                  </td>
                  <td>{resolveRelationLabel('clients', booking.clientId)}</td>
                  <td>{resolveRelationLabel('seances', booking.seanceId)}</td>
                  <td className="mono">{Array.isArray(booking.seats) ? booking.seats.join(', ') : booking.seats}</td>
                  <td className="tabular">{formatCurrency(booking.totalPrice, t('common.currency'))}</td>
                  <td>
                    <span className={`badge ${getStatusBadgeClass(booking.status)}`}>
                      {i18n.translateValue(booking.status)}
                    </span>
                  </td>
                </tr>
              ))}
              {recentBookings.length === 0 && (
                <tr><td colSpan="6" className="empty-state">{t('common.noResults')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
