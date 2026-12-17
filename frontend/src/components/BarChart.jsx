function BarChart({ data }) {
    if (!data || data.length === 0) return null;
  
    const width = 560;
    const height = 260;
    const padLeft = 34;
    const padRight = 16;
    const padTop = 26;
    const padBottom = 46;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;
    const maxValue = 10;
    const ticks = [0, 2.5, 5, 7.5, 10];
    const slot = plotW / data.length;
    const barW = Math.min(72, slot * 0.55);
    const maxIndex = data.reduce(
      (best, item, index) => (item.value > data[best].value ? index : best),
      0,
    );
  
    const yFor = (value) => padTop + plotH - (value / maxValue) * plotH;
  
    return (
      <svg
        className="chart-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Final score comparison chart"
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={padLeft}
              x2={width - padRight}
              y1={yFor(tick)}
              y2={yFor(tick)}
              stroke="#e3e7ee"
              strokeWidth="1"
            />
            <text
              x={padLeft - 8}
              y={yFor(tick) + 4}
              textAnchor="end"
              fontSize="11"
              fill="#667085"
            >
              {tick}
            </text>
          </g>
        ))}
  
        {data.map((item, index) => {
          const x = padLeft + index * slot + (slot - barW) / 2;
          const y = yFor(item.value);
          const h = Math.max(padTop + plotH - y, 0);
          const label =
            item.label.length > 14 ? item.label.slice(0, 13) + "…" : item.label;
  
          return (
            <g key={index}>
              <title>{`${item.label}: ${item.value.toFixed(2)} / 10`}</title>
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx="4"
                fill={index === maxIndex ? "#3b5bdb" : "#a5b4fc"}
              />
              <text
                x={x + barW / 2}
                y={y - 7}
                textAnchor="middle"
                fontSize="12"
                fontWeight="600"
                fill="#1c2430"
              >
                {item.value.toFixed(2)}
              </text>
              <text
                x={x + barW / 2}
                y={height - padBottom + 18}
                textAnchor="middle"
                fontSize="12"
                fill="#475467"
              >
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }
  
  export default BarChart;