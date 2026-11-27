import { formatTonnes, num, pct } from "../format";
import { cardTitle, kpi, ranks, simpleTable } from "../components";
import { mapComponent } from "../forecastMap";
import { icon } from "../icons";
export default function Forecast({
  s,
  geoPaths,
  onDistrict,
  onVerify,
  onSearch,
}) {
  const f = s.forecastSummary,
    provinces = s.forecastProvinces;
  const ftonnes = formatTonnes(f.covered_production_tonnes);
  const filtered = s.forecastDistricts.filter(function (r) {
    return (
      !s.search ||
      (r.province + " " + r.district)
        .toLowerCase()
        .indexOf(s.search.toLowerCase()) >= 0
    );
  });
  const alert = (
    <div className="soft-alert">
      คำพยากรณ์รุ่น A0 นี้ออกวันที่ 25 พ.ย. 2026 จากข้อมูลย้อนหลังที่อัปเดตถึง 30 ต.ค. 2026
      ไม่ใช่การพยากรณ์ที่เผยแพร่ ณ 1 ต.ค. และยังไม่มีผลผลิตจริงปี 2026 สำหรับตรวจสอบ
    </div>
  );
  const kpis = (
    <div className="grid grid4 section-margin">
      {kpi(
        "ปริมาณข้าวที่คาดว่าจะผลิตได้",
        ftonnes.value,
        ftonnes.unit +
          " · รวมเฉพาะ " +
          num(f.available_count) +
          " อำเภอที่พยากรณ์ได้",
        "wheat",
      )}
      {kpi(
        "จำนวนอำเภอที่พยากรณ์ได้",
        num(f.available_count) + " / " + num(f.registry_count),
        s.province ? "อำเภอในจังหวัดที่เลือก" : "อำเภอในพื้นที่ศึกษาทั้งหมด",
        "map",
      )}
      {kpi(
        "สัดส่วนอำเภอที่มีคำพยากรณ์",
        pct(f.coverage_pct),
        num(f.available_count) +
          " จาก " +
          num(f.registry_count) +
          " อำเภอ" +
          (s.province ? "ในจังหวัดนี้" : "ในพื้นที่ศึกษา"),
        "check-circle-2",
      )}
      {kpi(
        "อำเภอที่ยังพยากรณ์ไม่ได้",
        num(f.missing_count),
        f.missing_count
          ? "ไม่มีข้อมูลปี 2568 · ไม่แทนด้วยศูนย์"
          : "มีข้อมูลครบทุกอำเภอในพื้นที่ที่เลือก",
        "circle-alert",
        f.missing_count > 0,
      )}
    </div>
  );
  const sel = s.selectedDetail;
  const detail = sel ? (
    <div className="selection-box">
      <div className="selection-title">
        {sel.province + " · " + sel.district}
      </div>
      <div className="selection-grid">
        <div>
          <span>ผลผลิตที่คาดการณ์</span>
          <strong>
            {sel.production_tonnes === null
              ? "ไม่มีข้อมูล"
              : num(sel.production_tonnes, 0) + " ตัน"}
          </strong>
        </div>
        <div>
          <span>ผลผลิตเฉลี่ยต่อไร่ที่คาดการณ์</span>
          <strong>
            {sel.yield_kg_per_rai === null
              ? "ไม่มีข้อมูล"
              : num(sel.yield_kg_per_rai, 1) + " กก./ไร่"}
          </strong>
        </div>
        <div>
          <span>ผลผลิตปี 2568</span>
          <strong>{num(sel.production_lag_1_tonnes, 0) + " ตัน"}</strong>
        </div>
        <div>
          <span>สถานะ</span>
          <strong>
            {sel.status === "forecast_available"
              ? "พร้อมพยากรณ์"
              : "ขาดข้อมูลปี 2568"}
          </strong>
        </div>
      </div>
      <div className="inference-controls">
        <button
          className="button small-button"
          disabled={sel.status !== "forecast_available" || s.inferencePending}
          onClick={onVerify}
        >
          {s.inferencePending ? "กำลังคำนวณด้วยโมเดล A0…" : "ตรวจโมเดล A0 จากไฟล์ที่บันทึก"}
        </button>
        <div role="status">
          {s.inferenceError && <p className="error">{s.inferenceError}</p>}
          {s.inference && (
            <div className="inference-result">
              <span className="inline-pill">
                {s.inference.matches_saved_csv
                  ? "ผลตรงกับค่าพยากรณ์ที่บันทึกไว้"
                  : "พบความต่าง โปรดตรวจสอบ"}
              </span>
              <span>
                โมเดลคำนวณใหม่ {num(s.inference.production_tonnes, 0)} ตัน ·{" "}
                {num(s.inference.yield_kg_per_rai, 1)} กก./ไร่
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  ) : (
    <div className="table-hint">
      เลือกพื้นที่บนแผนที่ หรือเลือกแถวในตารางเพื่อดูรายละเอียด
    </div>
  );
  const mapCard = (
    <section className="card">
      {cardTitle(
        "แผนที่ผลคาดการณ์รายอำเภอ",
        "เลือกอำเภอบนแผนที่เพื่อดูผลคาดการณ์ปี 2569/70",
        <span className="inline-pill">322 อำเภอ</span>,
      )}
      {mapComponent(geoPaths, s.forecastDistricts, s.selectedKey, onDistrict)}
      {detail}
    </section>
  );
  const rankCard = (
    <section className="card">
      {cardTitle(
        s.province
          ? "ผลผลิตที่คาดการณ์ของจังหวัด" + s.province
          : "จังหวัดที่มีผลผลิตคาดการณ์สูง",
        "รวมเฉพาะอำเภอที่พยากรณ์ได้",
      )}
      {ranks(
        provinces.filter(function (r) {
          return !s.province || r.province === s.province;
        }),
        "province",
        "covered_production_tonnes",
        12,
      )}
      <div className="soft-alert section-margin">
        ยอดรวมจังหวัดคำนวณจากอำเภอที่มีค่าพยากรณ์เท่านั้น หากบางอำเภอขาดข้อมูล
        ยอดนี้จะยังไม่ใช่ยอดรวมทั้งจังหวัด
      </div>
    </section>
  );
  const headers = [
    {
      name: "province",
      label: "จังหวัด",
    },
    {
      name: "district",
      label: "อำเภอ",
    },
    {
      name: "production_tonnes",
      label: "ผลผลิต (ตัน)",
      num: true,
      render: function (r) {
        return num(r.production_tonnes, 0);
      },
    },
    {
      name: "yield_kg_per_rai",
      label: "ผลผลิตต่อไร่ (กก./ไร่)",
      num: true,
      render: function (r) {
        return num(r.yield_kg_per_rai, 1);
      },
    },
    {
      name: "status",
      label: "สถานะ",
      render: function (r) {
        return (
          <span
            className={
              r.status === "forecast_available"
                ? "status-available"
                : "status-missing"
            }
          >
            {r.status === "forecast_available" ? "มีค่าพยากรณ์" : "ไม่มีข้อมูลปี 2568"}
          </span>
        );
      },
    },
  ];
  const search = (
    <div className="filters">
      <div className="field">
        <label>ค้นหาจังหวัดหรืออำเภอ</label>
        <input
          className="search-input"
          placeholder="พิมพ์ชื่ออำเภอ..."
          value={s.search}
          onChange={(e) => onSearch(e.target.value)}
        />
      </div>
    </div>
  );
  const table = (
    <section className="card section-margin">
      {cardTitle(
        "ตารางผลคาดการณ์รายอำเภอ",
        "สามารถค้นหาและเลือกอำเภอได้",
        <a
          className="button outline small-button"
          href="/api/export/forecast2026.csv"
        >
          <span className="inline-action">
            {icon("download", {
              size: 15,
            })}
            ดาวน์โหลด CSV
          </span>
        </a>,
      )}
      {search}
      {simpleTable(headers, filtered, onDistrict)}
      <div className="table-hint">
        {"แสดง " + filtered.length + " รายการ · ข้อมูลขาดไม่ถูกแทนเป็น 0"}
      </div>
    </section>
  );
  return (
    <div>
      {alert}
      {kpis}
      <div className="coverage-explain">
        {icon("info", {
          size: 17,
        })}
        <span>
          {"สัดส่วนอำเภอที่มีคำพยากรณ์ = จำนวนอำเภอที่พยากรณ์ได้ ÷ จำนวนอำเภอทั้งหมดที่เคยอยู่ในข้อมูล" +
            (s.province ? "ของจังหวัด" + s.province : "ของภาคตะวันออกเฉียงเหนือ") +
            " (" +
            num(f.available_count) +
            " ÷ " +
            num(f.registry_count) +
            ") · เป็นสัดส่วนจำนวนอำเภอ ไม่ใช่ความแม่นยำของโมเดลหรือสัดส่วนพื้นที่ปลูก"}
        </span>
      </div>
      <div className="grid grid65 section-margin">
        {mapCard}
        {rankCard}
      </div>
      {table}
    </div>
  );
}
