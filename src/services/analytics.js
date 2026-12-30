import { i18n } from '../i18n/index.js';

/**
 * Palette éditoriale CinéStar (vermilion, laiton, ardoise chaude, sauge, terre cuite).
 * Aucun néon / arc-en-ciel générique.
 */
const getChartPalette = (theme) =>
  theme === 'light'
    ? ['#b01830', '#9c6f18', '#2d6a6a', '#4a5568', '#8f4426', '#33658a', '#6b5b4d', '#1f7a55']
    : ['#c81e3a', '#c99738', '#3c8c84', '#71717a', '#b85a38', '#4f7ea6', '#9a8470', '#2b936d'];

const REFERENCE_DATE = new Date('2026-12-30T23:59:59');

const isWithinPeriod = (dateStr, period) => {
  if (!period || period === 'all') return true;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return true;
  const diffDays = (REFERENCE_DATE.getTime() - parsed.getTime()) / (1000 * 60 * 60 * 24);
  if (period === 'day') return diffDays <= 1 && diffDays >= -1;
  if (period === 'week') return diffDays <= 7 && diffDays >= -7;
  if (period === 'month') return diffDays <= 31 && diffDays >= -31;
  if (period === 'year') return parsed.getFullYear() === REFERENCE_DATE.getFullYear();
  return true;
};

const getThemeColors = (theme) => {
  const isDark = theme !== 'light';
  return {
    text: isDark ? '#d4d0c8' : '#262420',
    muted: isDark ? '#8a867e' : '#6c6860',
    grid: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(23, 22, 20, 0.07)',
    border: isDark ? '#141414' : '#ffffff',
    accent: isDark ? '#c81e3a' : '#b01830',
    accentFill: isDark ? 'rgba(200, 30, 58, 0.14)' : 'rgba(176, 24, 48, 0.1)',
    brass: isDark ? '#c99738' : '#9c6f18',
  };
};

/**
 * Calcule dynamiquement tous les KPIs (avec sous-métriques contextuelles)
 * et les 6 graphiques Chart.js selon les filtres actifs.
 */
export const buildDashboardData = (collections, { period = 'all', genre = 'all', theme = 'dark' } = {}) => {
  const films = collections.films || [];
  const salles = collections.salles || [];
  const seances = collections.seances || [];
  const clients = collections.clients || [];
  const reservations = collections.reservations || [];

  const filmById = films.reduce((map, f) => ({ ...map, [f.id]: f }), {});
  const salleById = salles.reduce((map, s) => ({ ...map, [s.id]: s }), {});
  const seanceById = seances.reduce((map, s) => ({ ...map, [s.id]: s }), {});

  const filteredFilms = genre === 'all' ? films : films.filter((f) => f.genre === genre);
  const allowedFilmIds = new Set(filteredFilms.map((f) => f.id));

  const filteredSeances = seances.filter(
    (s) => allowedFilmIds.has(s.filmId) && isWithinPeriod(s.date, period)
  );
  const filteredReservations = reservations.filter((r) => {
    const seance = seanceById[r.seanceId];
    const filmMatch = !seance || allowedFilmIds.has(seance.filmId);
    return filmMatch && isWithinPeriod(r.bookingDate, period);
  });

  const nonCancelled = filteredReservations.filter((r) => r.status !== 'cancelled');
  const cancelledCount = filteredReservations.length - nonCancelled.length;
  const totalRevenue = nonCancelled.reduce((sum, r) => sum + Number(r.totalPrice || 0), 0);
  const totalTickets = nonCancelled.reduce((sum, r) => sum + Number(r.seatCount || 0), 0);
  const avgBooking = nonCancelled.length > 0 ? Math.round(totalRevenue / nonCancelled.length) : 0;

  const totalSeatsOffered = filteredSeances.reduce((sum, s) => sum + Number(s.totalSeats || 0), 0);
  const totalSeatsBooked = filteredSeances.reduce((sum, s) => sum + Number(s.bookedSeats || 0), 0);
  const occupancyRate = totalSeatsOffered > 0 ? Math.round((totalSeatsBooked / totalSeatsOffered) * 100) : 0;

  const activeSalles = salles.filter((s) => s.status === 'active').length;
  const nowShowing = filteredFilms.filter((f) => f.status === 'now_showing').length;
  const vipClients = clients.filter((c) => c.membership === 'vip' || c.membership === 'gold').length;
  const totalCapacity = salles.filter((s) => s.status === 'active').reduce((sum, s) => sum + Number(s.capacity || 0), 0);

  const kpis = {
    films: filteredFilms.length,
    filmsMeta: `${nowShowing} ${i18n.translateValue('now_showing').toLowerCase()}`,
    salles: activeSalles,
    sallesMeta: `${activeSalles}/${salles.length} · ${totalCapacity} ${i18n.t('common.seats')}`,
    seances: filteredSeances.length,
    seancesMeta: `${totalSeatsBooked}/${totalSeatsOffered} ${i18n.t('common.seats')}`,
    clients: clients.length,
    clientsMeta: `${vipClients} VIP / Gold`,
    reservations: filteredReservations.length,
    reservationsMeta: `${cancelledCount} ${i18n.translateValue('cancelled').toLowerCase()}`,
    revenue: totalRevenue,
    revenueMeta: `${totalTickets} ${i18n.t('dashboard.charts.ticketsSold').toLowerCase()}`,
    occupancy: occupancyRate,
    occupancyMeta: `${totalSeatsBooked} / ${totalSeatsOffered}`,
    avgTicket: avgBooking,
    avgTicketMeta: `${nonCancelled.length} active`,
    totalTickets,
  };

  const tc = getThemeColors(theme);
  const palette = getChartPalette(theme);
  const baseFont = { family: 'Inter, Cairo, system-ui, sans-serif', size: 11 };

  // 1. LINE / AREA CHART — Revenue trend
  const bucketRevenue = nonCancelled.reduce((acc, r) => {
    const bucket = period === 'year' || period === 'all' ? r.bookingDate.slice(0, 7) : r.bookingDate.slice(5);
    acc[bucket] = (acc[bucket] || 0) + Number(r.totalPrice || 0);
    return acc;
  }, {});
  const trendEntries = Object.entries(bucketRevenue).sort((a, b) => a[0].localeCompare(b[0]));

  const lineTrendConfig = {
    type: 'line',
    data: {
      labels: trendEntries.map(([date]) => date),
      datasets: [
        {
          label: i18n.t('dashboard.charts.revenueSeries'),
          data: trendEntries.map(([, val]) => val),
          borderColor: tc.accent,
          backgroundColor: tc.accentFill,
          borderWidth: 2,
          pointBackgroundColor: tc.accent,
          pointRadius: 3,
          pointHoverRadius: 5,
          tension: 0.28,
          fill: true,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: tc.muted, font: baseFont }, grid: { display: false } },
        y: { ticks: { color: tc.muted, font: baseFont }, grid: { color: tc.grid }, beginAtZero: true },
      },
    },
  };

  // 2. DOUGHNUT CHART — Reservations by status
  const statusOrder = ['confirmed', 'completed', 'pending', 'cancelled'];
  const statusColors = {
    confirmed: '#1f8a65',
    completed: '#4f7ea6',
    pending: '#c99738',
    cancelled: tc.accent,
  };
  const statusCounts = statusOrder.map((st) => filteredReservations.filter((r) => r.status === st).length);

  const donutStatusConfig = {
    type: 'doughnut',
    data: {
      labels: statusOrder.map((st) => i18n.translateValue(st)),
      datasets: [
        {
          data: statusCounts,
          backgroundColor: statusOrder.map((st) => statusColors[st]),
          borderColor: tc.border,
          borderWidth: 2,
          hoverOffset: 5,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '66%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: tc.text, font: baseFont, padding: 12, boxWidth: 10, usePointStyle: true },
        },
      },
    },
  };

  // 3. HORIZONTAL BAR CHART — Revenue by film
  const revenueByFilm = nonCancelled.reduce((acc, r) => {
    const seance = seanceById[r.seanceId];
    const film = seance ? filmById[seance.filmId] : null;
    if (!film) return acc;
    acc[film.title] = (acc[film.title] || 0) + Number(r.totalPrice || 0);
    return acc;
  }, {});
  const barEntries = Object.entries(revenueByFilm).sort((a, b) => b[1] - a[1]).slice(0, 7);

  const barRevenueConfig = {
    type: 'bar',
    data: {
      labels: barEntries.map(([title]) => (title.length > 22 ? `${title.slice(0, 21)}…` : title)),
      datasets: [
        {
          label: i18n.t('dashboard.charts.revenueSeries'),
          data: barEntries.map(([, val]) => val),
          backgroundColor: barEntries.map((_, i) => (i === 0 ? tc.accent : palette[i % palette.length])),
          borderRadius: 3,
          maxBarThickness: 22,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: tc.muted, font: baseFont }, grid: { color: tc.grid }, beginAtZero: true },
        y: { ticks: { color: tc.text, font: baseFont }, grid: { display: false } },
      },
    },
  };

  // 4. POLAR AREA CHART — Average occupancy by screen type
  const screenGroups = filteredSeances.reduce((acc, s) => {
    const salle = salleById[s.salleId];
    const type = salle?.screenType || '2D';
    if (!acc[type]) acc[type] = { booked: 0, total: 0 };
    acc[type].booked += Number(s.bookedSeats || 0);
    acc[type].total += Number(s.totalSeats || 0);
    return acc;
  }, {});
  const polarEntries = Object.entries(screenGroups).map(([type, stat]) => [
    type,
    stat.total > 0 ? Math.round((stat.booked / stat.total) * 100) : 0,
  ]);

  const polarOccupancyConfig = {
    type: 'polarArea',
    data: {
      labels: polarEntries.map(([type]) => type),
      datasets: [
        {
          label: i18n.t('dashboard.charts.occupancySeries'),
          data: polarEntries.map(([, rate]) => rate),
          backgroundColor: polarEntries.map((_, i) => `${palette[i % palette.length]}c0`),
          borderColor: tc.border,
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        r: {
          ticks: { color: tc.muted, backdropColor: 'transparent', font: baseFont },
          grid: { color: tc.grid },
          suggestedMax: 100,
        },
      },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: tc.text, font: baseFont, padding: 10, boxWidth: 10, usePointStyle: true },
        },
      },
    },
  };

  // 5. PIE CHART — Films by genre
  const genreCounts = filteredFilms.reduce((acc, film) => {
    acc[film.genre] = (acc[film.genre] || 0) + 1;
    return acc;
  }, {});
  const pieEntries = Object.entries(genreCounts).sort((a, b) => b[1] - a[1]);

  const pieGenreConfig = {
    type: 'pie',
    data: {
      labels: pieEntries.map(([g]) => i18n.translateValue(g)),
      datasets: [
        {
          data: pieEntries.map(([, count]) => count),
          backgroundColor: pieEntries.map((_, i) => palette[i % palette.length]),
          borderColor: tc.border,
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: tc.text, font: baseFont, padding: 10, boxWidth: 10, usePointStyle: true },
        },
      },
    },
  };

  // 6. SCATTER PLOT — Film rating vs Revenue
  const scatterPoints = filteredFilms.map((film) => ({
    x: Number(film.rating || 0),
    y: Number(revenueByFilm[film.title] || 0),
    title: film.title,
  }));

  const scatterConfig = {
    type: 'scatter',
    data: {
      datasets: [
        {
          label: i18n.t('dashboard.charts.ratingVsRevenue'),
          data: scatterPoints,
          backgroundColor: tc.brass,
          borderColor: tc.border,
          borderWidth: 1.5,
          pointRadius: 6,
          pointHoverRadius: 8,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.raw.title}: ${ctx.raw.x}/10 · ${ctx.raw.y} MAD`,
          },
        },
      },
      scales: {
        x: {
          title: { display: true, text: i18n.t('fields.rating'), color: tc.muted, font: baseFont },
          ticks: { color: tc.muted, font: baseFont },
          grid: { color: tc.grid },
          min: 6.5,
          max: 9.5,
        },
        y: {
          title: { display: true, text: i18n.t('dashboard.charts.revenueSeries'), color: tc.muted, font: baseFont },
          ticks: { color: tc.muted, font: baseFont },
          grid: { color: tc.grid },
          beginAtZero: true,
        },
      },
    },
  };

  const recentBookings = [...filteredReservations]
    .sort((a, b) => String(b.bookingDate).localeCompare(String(a.bookingDate)))
    .slice(0, 6);

  return {
    kpis,
    recentBookings,
    entityCounts: {
      films: films.length,
      salles: salles.length,
      seances: seances.length,
      clients: clients.length,
      reservations: reservations.length,
    },
    charts: {
      pieGenreConfig,
      donutStatusConfig,
      barRevenueConfig,
      lineTrendConfig,
      polarOccupancyConfig,
      scatterConfig,
    },
  };
};
