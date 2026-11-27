import { COLOR, num } from "./format";
import { empty } from "./components";
function lineChart(data, series, opts) {
  opts = opts || {};
  if (!data || data.length === 0) return empty("ยังไม่มีข้อมูลกราฟ");
  const W = 710,
    H = 270,
    left = 57,
    right = 20,
    top = 17,
    bottom = 42,
    plotW = W - left - right,
    plotH = H - top - bottom;
  const years = data.map(function (d) {
    return Number(d[opts.xKey || "year"]);
  });
  var ymin = opts.zeroMin ? 0 : Infinity,
    ymax = -Infinity;
  data.forEach(function (r) {
    series.forEach(function (s) {
      const v = Number(r[s.key]);
      if (isFinite(v)) {
        ymin = Math.min(ymin, v);
        ymax = Math.max(ymax, v);
      }
    });
  });
  if (!isFinite(ymin)) return empty();
  if (opts.zeroMin) ymin = 0;
  else {
    const gap = (ymax - ymin) * 0.14 || 1;
    ymin = Math.max(0, ymin - gap);
    ymax = ymax + gap;
  }
  if (ymax <= ymin) ymax = ymin + 1;
  const xpos = function (i) {
    return (
      left + (data.length === 1 ? plotW / 2 : (i * plotW) / (data.length - 1))
    );
  };
  const ypos = function (v) {
    return top + ((ymax - v) / (ymax - ymin)) * plotH;
  };
  const children = [];
  for (var j = 0; j <= 4; j++) {
    var v = ymin + ((ymax - ymin) * j) / 4;
    var yy = ypos(v);
    children.push(
      <line
        key={"g" + j}
        x1={left}
        y1={yy}
        x2={W - right}
        y2={yy}
        className="chart-guide"
      />,
    );
    children.push(
      <text
        key={"y" + j}
        x={left - 10}
        y={yy + 3}
        className="chart-label"
        textAnchor="end"
      >
        {opts.formatY
          ? opts.formatY(v)
          : opts.compact
            ? num(v / 1000, 1) + "k"
            : num(v, opts.yDigits || 0)}
      </text>,
    );
  }
  const step = years.length > 12 ? 2 : 1;
  years.forEach(function (yr, i) {
    if (i % step === 0 || i === years.length - 1)
      children.push(
        <text
          key={"x" + i}
          x={xpos(i)}
          y={H - 17}
          className="chart-label"
          textAnchor="middle"
        >
          {String(yr)}
        </text>,
      );
  });
  series.forEach(function (s, j) {
    const pts = data
      .map(function (r, i) {
        return Number(r[s.key]);
      })
      .map(function (v, i) {
        return isFinite(v) ? [xpos(i), ypos(v), v, i] : null;
      })
      .filter(Boolean);
    const d = pts
      .map(function (p, i) {
        return (i === 0 ? "M" : "L") + p[0].toFixed(2) + " " + p[1].toFixed(2);
      })
      .join(" ");
    children.push(
      <path
        key={"line" + j}
        d={d}
        className="chart-line"
        stroke={s.color || COLOR.green}
      />,
    );
    pts.forEach(function (p) {
      children.push(
        <circle
          key={s.key + p[3]}
          cx={p[0]}
          cy={p[1]}
          r={3.3}
          fill={s.color || COLOR.green}
          className="chart-point"
        >
          <title>
            {years[p[3]] +
              " (พ.ศ. " +
              (years[p[3]] + 543) +
              ") • " +
              s.label +
              ": " +
              num(p[2], opts.tipDigits === undefined ? 2 : opts.tipDigits) +
              (opts.tooltipUnit ? " " + opts.tooltipUnit : "")}
          </title>
        </circle>,
      );
    });
  });
  return (
    <div>
      <svg
        className="chart-svg"
        viewBox={"0 0 " + W + " " + H}
        role="img"
        aria-label={opts.label || "Line chart"}
      >
        {children}
      </svg>
      <div className="chart-legend">
        {series.map(function (s) {
          return (
            <span key={s.key}>
              <span
                className="legend-dot"
                style={{
                  background: s.color || COLOR.green,
                }}
              />
              {s.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
function scatter(data) {
  if (!data || !data.length) return empty();
  const W = 600,
    H = 300,
    margin = 45,
    plotW = W - margin - 15,
    plotH = H - margin - 15;
  const max =
    Math.max.apply(
      null,
      data.map(function (r) {
        return Math.max(Number(r.actual) || 0, Number(r.predicted) || 0);
      }),
    ) || 1;
  const pos = function (v) {
    return margin + (Number(v) / max) * plotW;
  };
  const yy = function (v) {
    return H - margin - (Number(v) / max) * plotH;
  };
  return (
    <svg
      viewBox={"0 0 " + W + " " + H}
      className="chart-svg"
      role="img"
      aria-label="Actual vs Predicted scatter"
    >
      {[
        <line
          key="diag"
          x1={margin}
          y1={H - margin}
          x2={W - 15}
          y2={15}
          stroke="#c0ccc4"
          strokeDasharray="7 5"
          strokeWidth={2}
        />,
      ]
        .concat(
          data.map(function (r, i) {
            return (
              <circle
                key={i}
                cx={pos(r.actual)}
                cy={yy(r.predicted)}
                r={2.6}
                fill="#338966"
                opacity={0.33}
              >
                <title>
                  {r.province +
                    " " +
                    r.district +
                    " " +
                    r.year +
                    "\nจริง " +
                    num(r.actual, 2) +
                    " · ทำนาย " +
                    num(r.predicted, 2)}
                </title>
              </circle>
            );
          }),
        )
        .concat([
          <text
            key="xl"
            x={W / 2}
            y={H - 6}
            textAnchor="middle"
            className="chart-label"
          >
            ค่าจริง (Actual)
          </text>,
          <text key="yl" x={15} y={19} className="chart-label">
            ค่าทำนาย ↑
          </text>,
        ])}
    </svg>
  );
}
export { lineChart, scatter };
