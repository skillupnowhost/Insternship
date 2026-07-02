import React, { useState, useEffect, useRef } from 'react';
import { LineChart, Calendar, RefreshCw } from 'lucide-react';

const HistoricalChart = () => {
  const [metric, setMetric] = useState('gold'); // gold, silver, eur, gbp, inr, aud
  const [filter, setFilter] = useState('1M'); // 1D, 7D, 1M, 3M, 6M, 1Y, All
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState([]);
  
  // Hover & Tooltip State
  const [hoverIndex, setHoverIndex] = useState(null);
  const [hoverPos, setHoverPos] = useState({ x: 0, y: 0 });
  const containerRef = useRef(null);

  // Generate realistic mock historical data
  const generateHistory = (selectedMetric, selectedFilter) => {
    setLoading(true);
    setError(null);

    // Simulate network delay
    setTimeout(() => {
      try {
        let points = 30;
        let baseVal = 2350.50;
        let volatility = 15;
        let unit = 'day';

        if (selectedMetric === 'gold') { baseVal = 2350.50; volatility = 15; }
        else if (selectedMetric === 'silver') { baseVal = 28.75; volatility = 0.3; }
        else if (selectedMetric === 'eur') { baseVal = 1.0850; volatility = 0.005; }
        else if (selectedMetric === 'gbp') { baseVal = 1.2720; volatility = 0.006; }
        else if (selectedMetric === 'inr') { baseVal = 83.45; volatility = 0.15; }
        else if (selectedMetric === 'aud') { baseVal = 0.6650; volatility = 0.004; }

        switch (selectedFilter) {
          case '1D':
            points = 24;
            volatility *= 0.15;
            unit = 'hour';
            break;
          case '7D':
            points = 7;
            volatility *= 0.5;
            unit = 'day';
            break;
          case '1M':
            points = 30;
            unit = 'day';
            break;
          case '3M':
            points = 90;
            volatility *= 1.8;
            unit = 'day';
            break;
          case '6M':
            points = 180;
            volatility *= 2.5;
            unit = 'day';
            break;
          case '1Y':
            points = 52;
            volatility *= 3.5;
            unit = 'week';
            break;
          case 'All':
            points = 120;
            volatility *= 6.0;
            unit = 'month';
            break;
          default:
            points = 30;
        }

        const historicalData = [];
        const now = new Date();
        let currentVal = baseVal * (0.9 + Math.random() * 0.15); // Start value

        for (let i = points - 1; i >= 0; i--) {
          const date = new Date(now);
          if (unit === 'hour') date.setHours(now.getHours() - i);
          else if (unit === 'day') date.setDate(now.getDate() - i);
          else if (unit === 'week') date.setDate(now.getDate() - (i * 7));
          else if (unit === 'month') date.setMonth(now.getMonth() - i);

          const change = (Math.random() - 0.49) * volatility; // slight upward drift
          currentVal = Math.max(0.0001, currentVal + change);

          historicalData.push({
            date: date.toLocaleDateString(undefined, { 
              month: 'short', 
              day: 'numeric',
              hour: unit === 'hour' ? 'numeric' : undefined,
              minute: unit === 'hour' ? '2-digit' : undefined
            }),
            value: currentVal
          });
        }

        setData(historicalData);
      } catch (err) {
        setError('Failed to fetch chart details. Please refresh.');
      } finally {
        setLoading(false);
      }
    }, 450);
  };

  useEffect(() => {
    generateHistory(metric, filter);
  }, [metric, filter]);

  // Handle interactive SVG hover mapping
  const handleMouseMove = (e) => {
    if (!containerRef.current || data.length === 0 || loading) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const paddingLeft = 50;
    const paddingRight = 20;
    const chartWidth = rect.width - paddingLeft - paddingRight;

    // Calculate nearest data point index
    let relativeX = x - paddingLeft;
    if (relativeX < 0) relativeX = 0;
    if (relativeX > chartWidth) relativeX = chartWidth;

    const fraction = relativeX / chartWidth;
    let index = Math.round(fraction * (data.length - 1));
    if (index < 0) index = 0;
    if (index >= data.length) index = data.length - 1;

    setHoverIndex(index);
    setHoverPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const handleMouseLeave = () => {
    setHoverIndex(null);
  };

  // SVG dimensions
  const width = 600;
  const height = 240;
  const paddingLeft = 50;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  // Calculate scaling factors
  const values = data.map(d => d.value);
  const maxVal = Math.max(...values, 0.0001);
  const minVal = Math.min(...values, maxVal);
  const valRange = maxVal - minVal || 1;
  const yBuffer = valRange * 0.1; // Add 10% space top and bottom

  const yMax = maxVal + yBuffer;
  const yMin = Math.max(0, minVal - yBuffer);
  const yRange = yMax - yMin || 1;

  // Generate SVG points
  const points = data.map((d, index) => {
    const x = paddingLeft + (index / (data.length - 1)) * chartWidth;
    const y = paddingTop + chartHeight - ((d.value - yMin) / yRange) * chartHeight;
    return { x, y, value: d.value, date: d.date };
  });

  // Construct path string
  let pathD = '';
  let areaD = '';
  if (points.length > 0) {
    pathD = `M ${points[0].x} ${points[0].y} ` + points.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ');
    // Close area for the gradient background fill
    areaD = `${pathD} L ${points[points.length - 1].x} ${paddingTop + chartHeight} L ${points[0].x} ${paddingTop + chartHeight} Z`;
  }

  // Currency formats
  const formatVal = (val) => {
    if (metric === 'gold') return `$${val.toFixed(2)}`;
    if (metric === 'silver') return `$${val.toFixed(2)}`;
    if (metric === 'inr') return `₹${val.toFixed(2)}`;
    return `$${val.toFixed(4)}`;
  };

  return (
    <div className="dashboard-card" style={{ width: '100%', marginBottom: '2rem' }}>
      {/* Header and Controls */}
      <div className="card-header" style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <LineChart size={20} color="var(--primary-gold)" />
          <h3 style={{ margin: 0 }}>Historical Price Trends</h3>
        </div>
        
        {/* Metric Selector tabs */}
        <div className="header-nav" style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
          {['gold', 'silver', 'eur', 'gbp', 'inr', 'aud'].map(m => (
            <button
              key={m}
              onClick={() => setMetric(m)}
              className={`btn ${metric === m ? 'btn-primary' : 'btn-outline'}`}
              style={{ padding: '0.3rem 0.75rem', fontSize: '0.8rem', width: 'auto', textTransform: 'uppercase' }}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Time filters and Reload */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ display: 'flex', gap: '0.25rem' }}>
          {['1D', '7D', '1M', '3M', '6M', '1Y', 'All'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                background: filter === f ? 'var(--primary-gold)' : 'transparent',
                color: filter === f ? 'var(--bg-dark)' : 'var(--text-muted)',
                border: 'none',
                borderRadius: '4px',
                padding: '0.25rem 0.6rem',
                fontSize: '0.8rem',
                cursor: 'pointer',
                fontWeight: 'bold',
                transition: 'all 0.2s'
              }}
            >
              {f}
            </button>
          ))}
        </div>
        <button 
          onClick={() => generateHistory(metric, filter)} 
          style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.8rem' }}
        >
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Main Chart viewport */}
      <div 
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ position: 'relative', width: '100%', height: '240px', background: 'rgba(255,255,255,0.01)', borderRadius: '4px', overflow: 'hidden' }}
      >
        {loading ? (
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: 'var(--text-muted)' }}>
            <RefreshCw className="animate-spin" size={20} /> Loading historical charts...
          </div>
        ) : error ? (
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444', fontWeight: '500' }}>
            {error}
          </div>
        ) : data.length === 0 ? (
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            No historical data found.
          </div>
        ) : (
          <>
            {/* SVG line and scales */}
            <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" preserveAspectRatio="none">
              <defs>
                <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary-gold)" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="var(--primary-gold)" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((val, idx) => {
                const y = paddingTop + val * chartHeight;
                return (
                  <line 
                    key={idx} 
                    x1={paddingLeft} 
                    y1={y} 
                    x2={width - paddingRight} 
                    y2={y} 
                    stroke="var(--glass-border)" 
                    strokeWidth="1" 
                    strokeDasharray="4 4" 
                  />
                );
              })}

              {/* X Axis Date labels (First, Middle, Last) */}
              {data.length > 1 && (
                <>
                  <text x={paddingLeft} y={height - 10} fill="var(--text-muted)" fontSize="10" textAnchor="start">
                    {data[0].date}
                  </text>
                  <text x={paddingLeft + chartWidth / 2} y={height - 10} fill="var(--text-muted)" fontSize="10" textAnchor="middle">
                    {data[Math.floor(data.length / 2)].date}
                  </text>
                  <text x={width - paddingRight} y={height - 10} fill="var(--text-muted)" fontSize="10" textAnchor="end">
                    {data[data.length - 1].date}
                  </text>
                </>
              )}

              {/* Y Axis Value labels (Min, Max) */}
              <text x={paddingLeft - 8} y={paddingTop + 5} fill="var(--text-muted)" fontSize="10" textAnchor="end">
                {formatVal(yMax)}
              </text>
              <text x={paddingLeft - 8} y={paddingTop + chartHeight} fill="var(--text-muted)" fontSize="10" textAnchor="end">
                {formatVal(yMin)}
              </text>

              {/* Chart Line and Area Fill */}
              {areaD && <path d={areaD} fill="url(#chartGrad)" />}
              {pathD && <path d={pathD} fill="none" stroke="var(--primary-gold)" strokeWidth="2.5" strokeLinecap="round" />}

              {/* Hover States */}
              {hoverIndex !== null && points[hoverIndex] && (
                <>
                  {/* Vertical Guide line */}
                  <line 
                    x1={points[hoverIndex].x} 
                    y1={paddingTop} 
                    x2={points[hoverIndex].x} 
                    y2={paddingTop + chartHeight} 
                    stroke="var(--primary-silver)" 
                    strokeWidth="1.5" 
                    strokeDasharray="3 3" 
                  />
                  {/* Active Point Circle */}
                  <circle 
                    cx={points[hoverIndex].x} 
                    cy={points[hoverIndex].y} 
                    r="5" 
                    fill="var(--bg-darker)" 
                    stroke="var(--primary-gold)" 
                    strokeWidth="2.5" 
                  />
                </>
              )}
            </svg>

            {/* Tooltip Overlay */}
            {hoverIndex !== null && points[hoverIndex] && (
              <div style={{
                position: 'absolute',
                top: `${Math.max(10, hoverPos.y - 65)}px`,
                left: `${Math.min(containerRef.current.clientWidth - 130, Math.max(10, hoverPos.x - 60))}px`,
                background: 'var(--bg-darker)',
                border: '1px solid var(--primary-gold)',
                borderRadius: '4px',
                padding: '0.4rem 0.6rem',
                fontSize: '0.75rem',
                color: 'var(--text-main)',
                pointerEvents: 'none',
                boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                zIndex: 10
              }}>
                <div style={{ color: 'var(--text-muted)', marginBottom: '0.15rem' }}>{points[hoverIndex].date}</div>
                <div style={{ fontWeight: 'bold', color: 'var(--primary-gold)' }}>{formatVal(points[hoverIndex].value)}</div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default HistoricalChart;
