import { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';

export default function ChartCard({ title, config }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || !config) return;
    if (chartRef.current) chartRef.current.destroy();
    chartRef.current = new Chart(canvasRef.current, config);
    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [config]);

  return (
    <section className="card">
      <div className="card-header">
        <h3 className="card-title">{title}</h3>
      </div>
      <div className="chart-box">
        <canvas ref={canvasRef} aria-label={title} />
      </div>
    </section>
  );
}
