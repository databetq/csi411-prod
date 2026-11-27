import { COLOR, num, formatTonnes, tonnesText } from "../format";
import { cardTitle, kpi, note, ranks, simpleTable } from "../components";
import { lineChart } from "../charts";
import { icon } from "../icons";
export default function Overview({
  s,
  onTrendMetric,
  onToggleTrend,
  onForecast,
}) {
  const o = s.overview,
    tr = s.trend,
    ranking = s.provinceRanking;
  const kpis = (
    <div className="grid grid4">
      {kpi(
        "ผลผลิตจริง ปี " + (s.year + 543),
        formatTonnes(o.production_tonnes).value,
        formatTonnes(o.production_tonnes).unit + " · จากข้อมูลระดับอำเภอ",
        "wheat",
      )}
      {kpi(
        "ผลผลิตเฉลี่ย",
        num(o.weighted_yield_kg_per_rai, 1),
        "กก./ไร่ · ถ่วงน้ำหนักด้วยพื้นที่เก็บเกี่ยว",
        "trending-up",
      )}
      {kpi(
        "จำนวนอำเภอในข้อมูล",
        num(o.n_districts),
        "รายการอำเภอที่รายงานในปีนี้",
        "map-pin",
      )}
      {kpi(
        "รายการที่ต้องตรวจสอบ",
        num(o.flagged_rows),
        "รายการที่ควรตรวจสอบ · ยังไม่ได้ยืนยันว่าผิด",
        "circle-alert",
        o.flagged_rows > 0,
      )}
    </div>
  );
  const isYield = s.trendMetric === "yield";
  const maximum = tr.length
    ? Math.max.apply(
        null,
        tr.map(function (r) {
          return Number(r.production_tonnes) || 0;
        }),
      )
    : 0;
  const unitScale = maximum >= 1000000 ? 1000000 : 1;
  const productionUnit = unitScale === 1000000 ? "ล้านตัน" : "ตัน";
  const trendPoints = tr.map(function (r) {
    return {
      year: Number(r.year),
      value: isYield
        ? r.weighted_yield
        : Number(r.production_tonnes) / unitScale,
    };
  });
  const trendSeries = [
    {
      key: "value",
      label: isYield
        ? "ผลผลิตเฉลี่ยต่อไร่ (กก./ไร่)"
        : "ผลผลิตรวม (" + productionUnit + ")",
      color: COLOR.green,
    },
  ];
  const controls = (
    <div
      className="chart-switch"
      role="group"
      aria-label="เลือกประเภทข้อมูลในกราฟ"
    >
      <button
        type="button"
        className={"chart-switch-button" + (!isYield ? " active" : "")}
        aria-pressed={!isYield}
        onClick={() => onTrendMetric("production")}
      >
        ผลผลิตรวม
      </button>
      <button
        type="button"
        className={"chart-switch-button" + (isYield ? " active" : "")}
        aria-pressed={isYield}
        onClick={() => onTrendMetric("yield")}
      >
        ผลผลิตเฉลี่ยต่อไร่
      </button>
    </div>
  );
  const detailRows = tr.map(function (r) {
    return {
      year: r.year,
      season: r.year + 543 + "/" + String(r.year + 544).slice(-2),
      yield: r.weighted_yield,
      production: r.production_tonnes,
      n: r.n_districts,
    };
  });
  const trendCard = (
    <section className="card">
      {cardTitle(
        "แนวโน้มการผลิตข้าวนาปี",
        "ปีเริ่มฤดูเพาะปลูก 2012–2025 · " +
          (s.province ? "จังหวัด" + s.province : "20 จังหวัดในภาคตะวันออกเฉียงเหนือ"),
        controls,
      )}
      <div className="chart-current-label">
        {isYield
          ? "ผลผลิตเฉลี่ยต่อพื้นที่เก็บเกี่ยว (กก./ไร่)"
          : "ปริมาณผลผลิตรวม (" + productionUnit + ")"}
      </div>
      {lineChart(trendPoints, trendSeries, {
        label: "แนวโน้ม" + (isYield ? "ผลผลิตต่อไร่" : "ผลผลิตรวม") + "ตามปี",
        zeroMin: !isYield,
        yDigits: isYield ? 1 : unitScale === 1000000 ? 2 : 0,
        tipDigits: isYield ? 1 : unitScale === 1000000 ? 2 : 0,
        tooltipUnit: isYield ? "กก./ไร่" : productionUnit,
      })}
      <div className="caption">
        ชี้จุดบนกราฟเพื่อดูค่าของแต่ละปี • ผลผลิตเฉลี่ยต่อไร่ = ผลผลิตรวม (กก.) ÷ พื้นที่เก็บเกี่ยวรวม
        (ไร่) ไม่ใช่ค่าเฉลี่ย Yield รายอำเภอ
      </div>
      <button
        type="button"
        className="button outline small-button show-trend-table"
        aria-expanded={s.trendExpanded}
        onClick={onToggleTrend}
      >
        <span className="inline-action">
          {icon(s.trendExpanded ? "chevron-up" : "chevron-down", {
            size: 15,
          })}
          {s.trendExpanded ? "ซ่อนตารางข้อมูลรายปี" : "ดูตัวเลขรายปีทั้งหมด (2012–2025)"}
        </span>
      </button>
      {s.trendExpanded ? (
        <div className="trend-detail-table">
          {simpleTable(
            [
              {
                name: "season",
                label: "ฤดูเพาะปลูก",
              },
              {
                name: "production",
                label: "ผลผลิตรวม (ตัน)",
                num: true,
                render: function (r) {
                  return num(r.production, 0);
                },
              },
              {
                name: "yield",
                label: "ผลผลิตเฉลี่ย (กก./ไร่)",
                num: true,
                render: function (r) {
                  return num(r.yield, 1);
                },
              },
              {
                name: "n",
                label: "อำเภอที่มีข้อมูล",
                num: true,
              },
            ],
            detailRows,
          )}
          <div className="caption">
            บางปีมีข้อมูลอำเภอไม่ครบ 322 แห่ง และค่า Yield
            คำนวณแบบถ่วงน้ำหนักด้วยพื้นที่เก็บเกี่ยว
          </div>
        </div>
      ) : null}
    </section>
  );
  const rankCard = (
    <section className="card">
      {cardTitle("10 จังหวัดที่ผลิตมากที่สุด", "ผลผลิตจริง ปี " + s.year)}
      {ranks(
        s.province
          ? ranking.filter(function (r) {
              return r.province === s.province;
            })
          : ranking,
        "province",
        "production_tonnes",
        10,
      )}
      <div className="caption">อันดับแสดงผลผลิตรวม ไม่ใช่ Yield ต่อไร่</div>
    </section>
  );
  const infoCard = (
    <section className="card">
      {cardTitle("ภาพรวมการสำรวจข้อมูล", "งานวิจัยครอบคลุม 14 ฤดู · 20 จังหวัด")}
      <div
        className="note-grid"
        style={{
          gridTemplateColumns: "1fr 1fr",
        }}
      >
        {note("2012–2025", "ข้อมูลข้าวนาปี 14 ฤดูเพาะปลูก")}
        {note("322 อำเภอ", "ทะเบียนอำเภอที่เคยปรากฏในข้อมูล")}
        {note("4,461 รายการ", "ข้อมูลจริงระดับอำเภอ–ปี")}
        {note("CHIRPS", "ข้อมูลฝนพฤษภาคม–สิงหาคม")}
      </div>
      <div className="footnote">
        ผลรวมปีหนึ่ง ๆ อาจมีจำนวนอำเภอไม่ครบ 322 เพราะข้อมูลต้นทางขาดบางฤดู
      </div>
    </section>
  );
  const forecastCard = (
    <section className="card">
      {cardTitle(
        "พร้อมสำหรับ Forecast 2026",
        "A0 · Random Forest (ไม่แปลง Log Target)",
      )}
      <div className="big-total">
        {tonnesText(s.meta.forecast_total_tonnes)}
      </div>
      <p className="caption">ยอดผลผลิตคาดการณ์สำหรับ 316/322 อำเภอที่มีข้อมูลปี 2025</p>
      <div className="progress">
        <div
          className="progress-bar"
          style={{
            width: "98.14%",
          }}
        />
      </div>
      <p className="caption">
        มีค่าพยากรณ์ 316 จาก 322 อำเภอที่เคยพบในชุดข้อมูล · ฤดู 2569/70
      </p>
      <button className="button" onClick={onForecast}>
        <span className="inline-action">
          ดูผลคาดการณ์
          {icon("arrow-right", {
            size: 15,
          })}
        </span>
      </button>
    </section>
  );
  return (
    <div>
      {kpis}
      <div className="grid grid65 section-margin">
        {trendCard}
        {rankCard}
      </div>
      <div className="grid grid2 section-margin">
        {infoCard}
        {forecastCard}
      </div>
    </div>
  );
}
