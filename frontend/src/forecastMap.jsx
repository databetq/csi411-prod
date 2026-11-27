import { num } from "./format";
import { empty } from "./components";
function geomPaths(geo) {
  if (!geo || !geo.features) return [];
  const fs = geo.features,
    coords = [];
  fs.forEach(function (f) {
    const g = f.geometry;
    const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
    polys.forEach(function (poly) {
      poly.forEach(function (ring) {
        ring.forEach(function (pt) {
          coords.push(pt);
        });
      });
    });
  });
  const lon = coords.map(function (v) {
    return v[0];
  });
  const lat = coords.map(function (v) {
    return v[1];
  });
  const lo = Math.min.apply(null, lon),
    hi = Math.max.apply(null, lon),
    la = Math.min.apply(null, lat),
    ha = Math.max.apply(null, lat);
  const W = 540,
    H = 440,
    pad = 17;
  const sx = (W - 2 * pad) / (hi - lo),
    sy = (H - 2 * pad) / (ha - la),
    scale = Math.min(sx, sy);
  const px = pad + (W - 2 * pad - (hi - lo) * scale) / 2;
  const py = pad + (H - 2 * pad - (ha - la) * scale) / 2;
  function pt(p) {
    return [
      (px + (p[0] - lo) * scale).toFixed(1),
      (py + (ha - p[1]) * scale).toFixed(1),
    ];
  }
  return fs.map(function (f) {
    const g = f.geometry,
      polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
    const d = [];
    polys.forEach(function (poly) {
      poly.forEach(function (ring) {
        if (!ring.length) return;
        d.push(
          ring
            .map(function (p, i) {
              const xy = pt(p);
              return (i === 0 ? "M" : "L") + xy[0] + "," + xy[1];
            })
            .join(" ") + " Z",
        );
      });
    });
    return {
      key: f.properties.district_key,
      province: f.properties.province,
      district: f.properties.district,
      path: d.join(" "),
    };
  });
}
function mapComponent(paths, values, selected, fn) {
  if (!paths || !paths.length) return empty("กำลังโหลดแผนที่…");
  const dict = {};
  (values || []).forEach(function (r) {
    dict[r.district_key] = r;
  });
  const max =
    Math.max.apply(
      null,
      (values || []).map(function (r) {
        return Number(r.production_tonnes) || 0;
      }),
    ) || 1;
  function color(v) {
    if (v === null || v === undefined) return "#e2e9e4";
    const t = Math.sqrt(Math.max(0, Number(v)) / max);
    return t < 0.2
      ? "#c5e6d0"
      : t < 0.4
        ? "#8fcdab"
        : t < 0.6
          ? "#58ad81"
          : t < 0.8
            ? "#308c64"
            : "#1d6149";
  }
  const shapes = paths.map(function (f) {
    const d = dict[f.key];
    const v = d ? d.production_tonnes : null;
    return (
      <path
        key={f.key}
        d={f.path}
        fill={color(v)}
        className={"map-shape" + (selected === f.key ? " is-active" : "")}
        onClick={function () {
          fn(f.key);
        }}
      >
        <title>
          {f.province +
            " / " +
            f.district +
            "\n" +
            (v === null || v === undefined ? "ไม่มีค่าพยากรณ์" : num(v, 0) + " ตัน")}
        </title>
      </path>
    );
  });
  return (
    <div>
      <svg
        viewBox="0 0 540 440"
        className="map-svg"
        role="img"
        aria-label="แผนที่อำเภอภาคตะวันออกเฉียงเหนือ"
        preserveAspectRatio="xMidYMid meet"
      >
        <g className="map-relief">{shapes}</g>
      </svg>
      <div className="map-legend">
        {[
          ["#c5e6d0", "ต่ำ"],
          ["#58ad81", "ปานกลาง"],
          ["#1d6149", "สูง"],
          ["#e2e9e4", "ขาดข้อมูล"],
        ].map(function (t) {
          return (
            <span key={t[1]}>
              <span
                className="legend-swatch"
                style={{
                  background: t[0],
                }}
              />
              {t[1]}
            </span>
          );
        })}
      </div>
      <div className="caption">
        คลิกแผนที่เพื่อดูผลรายอำเภอ • สีเทาหมายถึงขาดข้อมูลหรืออยู่นอกตัวกรอง • สีอ้างอิง
        Production ไม่ใช่ Yield
      </div>
    </div>
  );
}
export { geomPaths, mapComponent };
