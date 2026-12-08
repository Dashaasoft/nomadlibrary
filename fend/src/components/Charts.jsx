import { compact } from "../adminUtils";

const pathOf = (points) =>
  points.map((point, index) => `${index ? "L" : "M"}${point.x} ${point.y}`).join(" ");

export function LineChart({
  data = [],
  color = "#70866e",
  format = (value) => value,
  axisFormat = compact,
  height = 190,
}) {
  if (!data.length) {
    return <div className="chart-empty">Мэдээлэл алга</div>;
  }

  const width = 640;
  const padLeft = 56;
  const padRight = 14;
  const padTop = 16;
  const padBottom = 26;
  const innerWidth = width - padLeft - padRight;
  const innerHeight = height - padTop - padBottom;
  const max = Math.max(1, ...data.map((item) => Number(item.value) || 0));
  const stepX = data.length > 1 ? innerWidth / (data.length - 1) : 0;

  const points = data.map((item, index) => {
    const value = Number(item.value) || 0;
    return {
      ...item,
      x: padLeft + index * stepX,
      y: padTop + innerHeight - (value / max) * innerHeight,
    };
  });

  const first = points[0];
  const last = points[points.length - 1];
  const area = `${pathOf(points)} L${last.x} ${padTop + innerHeight} L${first.x} ${padTop + innerHeight} Z`;
  const labelStep = Math.max(1, Math.ceil(data.length / 8));

  return (
    <div className="chart-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="chart-svg"
        role="img"
        aria-label="График"
      >
        {[0, 0.5, 1].map((ratio) => (
          <line
            key={ratio}
            x1={padLeft}
            x2={width - padRight}
            y1={padTop + innerHeight * ratio}
            y2={padTop + innerHeight * ratio}
            className="chart-grid"
          />
        ))}

        <path d={area} fill={color} opacity="0.12" />
        <path
          d={pathOf(points)}
          fill="none"
          stroke={color}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((point) => (
          <circle key={point.label} cx={point.x} cy={point.y} r="3.2" fill={color}>
            <title>{`${point.label}: ${format(point.value)}`}</title>
          </circle>
        ))}

        {points.map((point, index) =>
          index % labelStep === 0 || index === points.length - 1 ? (
            <text
              key={`label-${point.label}`}
              x={point.x}
              y={height - 8}
              textAnchor="middle"
              className="chart-axis"
            >
              {point.label}
            </text>
          ) : null,
        )}

        <text x={padLeft - 8} y={padTop + 5} textAnchor="end" className="chart-axis">
          {axisFormat(max)}
        </text>
        <text
          x={padLeft - 8}
          y={padTop + innerHeight + 4}
          textAnchor="end"
          className="chart-axis"
        >
          0
        </text>
      </svg>
    </div>
  );
}

export function BarList({ items = [], format = (value) => value, emptyText = "Мэдээлэл алга" }) {
  if (!items.length) return <div className="chart-empty">{emptyText}</div>;

  const max = Math.max(1, ...items.map((item) => Number(item.value) || 0));

  return (
    <div className="bar-list">
      {items.map((item) => (
        <div className="bar-row" key={item.key ?? item.label}>
          <div className="bar-label">
            <span title={item.label}>{item.label}</span>
            {item.note && <small>{item.note}</small>}
          </div>
          <span className="bar-track">
            <span
              className="bar-fill"
              style={{ width: `${((Number(item.value) || 0) / max) * 100}%` }}
            />
          </span>
          <span className="bar-value">{format(item.value)}</span>
        </div>
      ))}
    </div>
  );
}
