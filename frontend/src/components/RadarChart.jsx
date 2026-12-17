const COLORS = [
    "#3b5bdb",
    "#0e9f6e",
    "#d97706",
    "#dc2626",
    "#7c3aed",
    "#0891b2",
    "#be185d",
    "#4d7c0f",
  ];
  
  function RadarChart({ criteria, series }) {
    if (!criteria || criteria.length < 3) {
      return (
        <p className="muted chart-empty">
          Radar chart needs at least 3 criteria.
        </p>
      );
    }
  
    if (!series || series.length === 0) return null;
  
    const width = 520;
    const height = 420;
    const cx = width / 2;
    const cy = 200;
    const R = 120;
    const n = criteria.length;
    const maxValue = 10;
    const levels = [2, 4, 6, 8, 10];
  
    const point = (value, index) => {
      const angle = -Math.PI / 2 + (index * 2 * Math.PI) / n;
      const r = (value / maxValue) * R;
      return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
    };
  
    const ringPoints = (level) =>
      criteria
        .map((_, index) => point(level, index).join(","))
        .join(" ");
  
    return (
      <div>
        <svg
          className="chart-svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Criteria profile radar chart"
        >
          {levels.map((level) => (
            <polygon
              key={level}
              points={ringPoints(level)}
              fill="none"
              stroke="#e3e7ee"
              strokeWidth="1"
            />
          ))}
  
          {criteria.map((criterion, index) => {
            const [x, y] = point(maxValue, index);
            return (
              <line
                key={index}
                x1={cx}
                y1={cy}
                x2={x}
                y2={y}
                stroke="#e3e7ee"
                strokeWidth="1"
              />
            );
          })}
  
          {series.map((entry, sIndex) => {
            const color = COLORS[sIndex % COLORS.length];
            const pts = entry.values
              .map((value, index) =>
                point(Number(value) || 0, index).join(","),
              )
              .join(" ");
  
            return (
              <polygon
                key={sIndex}
                points={pts}
                fill={color}
                fillOpacity="0.12"
                stroke={color}
                strokeWidth="2"
                strokeLinejoin="round"
              />
            );
          })}
  
          {criteria.map((criterion, index) => {
            const angle = -Math.PI / 2 + (index * 2 * Math.PI) / n;
            const lx = cx + (R + 22) * Math.cos(angle);
            const ly = cy + (R + 22) * Math.sin(angle);
            const cos = Math.cos(angle);
            const anchor =
              Math.abs(cos) < 0.2 ? "middle" : cos > 0 ? "start" : "end";
            const label =
              criterion.length > 12
                ? criterion.slice(0, 11) + "…"
                : criterion;
  
            return (
              <text
                key={index}
                x={lx}
                y={ly + 4}
                textAnchor={anchor}
                fontSize="12"
                fill="#475467"
              >
                {label}
              </text>
            );
          })}
        </svg>
  
        <div className="chart-legend">
          {series.map((entry, index) => (
            <span className="legend-item" key={index}>
              <span
                className="legend-dot"
                style={{ background: COLORS[index % COLORS.length] }}
              />
              {entry.name}
            </span>
          ))}
        </div>
      </div>
    );
  }
  
  export default RadarChart;