import { COLOR, fullModelName, num } from "../format";
import { cardTitle, kpi, note, simpleTable } from "../components";
import { lineChart, scatter } from "../charts";
import { icon } from "../icons";
export default function Model({ s, onVariant }) {
  const unit = s.target === "Production" ? "ตัน/อำเภอ" : "กก./ไร่";
  const sum = s.modelSummary.slice().sort(function (a, b) {
      return (
        ["BASE", "A0", "A1", "A2", "A3"].indexOf(a.variant) -
        ["BASE", "A0", "A1", "A2", "A3"].indexOf(b.variant)
      );
    }),
    selected =
      sum.find(function (r) {
        return r.variant === s.variant;
      }) || {};
  const baseline =
    sum.find(function (r) {
      return r.variant === "BASE";
    }) || {};
  const years = [2018, 2019, 2020, 2021, 2022, 2023];
  const comparisonVariant = s.variant === "BASE" ? "A0" : s.variant;
  const yearly = years.map(function (y) {
    const a = s.modelYearly.find(function (r) {
      return r.year === y && r.variant === "BASE";
    });
    const b = s.modelYearly.find(function (r) {
      return r.year === y && r.variant === comparisonVariant;
    });
    return {
      year: y,
      base: a ? a.MAE : null,
      choice: b ? b.MAE : null,
    };
  });
  const titleFull = fullModelName(s.variant),
    scope = s.province ? "จังหวัด" + s.province : "ทุกจังหวัดในพื้นที่ศึกษา";
  const mainSeries = [
    {
      key: "base",
      label: "Baseline — ใช้ค่าปีก่อน",
      color: COLOR.orange,
    },
    {
      key: "choice",
      label: fullModelName(comparisonVariant),
      color: COLOR.green,
    },
  ];
  const selectedRows = s.modelPredictions.length;
  const improvement =
    baseline.MAE && selected.MAE !== undefined
      ? (100 * (baseline.MAE - selected.MAE)) / baseline.MAE
      : null;
  const improvementText =
    s.variant === "BASE"
      ? "Baseline คือจุดอ้างอิงสำหรับเปรียบเทียบกับโมเดลอื่น"
      : improvement === null
        ? "กำลังคำนวณเทียบ Baseline"
        : improvement >= 0
          ? "MAE ลดลง " + num(improvement, 2) + "% เมื่อเทียบกับวิธีใช้ค่าปีก่อน"
          : "MAE สูงกว่าวิธีใช้ค่าปีก่อน " + num(-improvement, 2) + "%";
  const featureRows = [
    {
      feature: "จังหวัด (province)",
      meaning: "พื้นที่ตั้งของอำเภอ",
      window: "ข้อมูลระบุตำแหน่ง",
      type: "กลุ่ม (Categorical)",
    },
    {
      feature: "อำเภอ (district)",
      meaning: "ชื่ออำเภอที่ต้องการพยากรณ์",
      window: "ข้อมูลระบุตำแหน่ง",
      type: "กลุ่ม (Categorical)",
    },
    {
      feature: "yield_lag_1",
      meaning: "ผลผลิตเฉลี่ยต่อไร่ของอำเภอในฤดูก่อน",
      window: "ปีก่อนหน้า (t−1)",
      type: "กก./ไร่",
    },
    {
      feature: "production_lag_1_tonnes",
      meaning: "ปริมาณผลผลิตข้าวจริงของอำเภอในฤดูก่อน",
      window: "ปีก่อนหน้า (t−1)",
      type: "ตัน",
    },
    {
      feature: "planted_lag_1_rai",
      meaning: "พื้นที่เพาะปลูกข้าวของอำเภอในฤดูก่อน",
      window: "ปีก่อนหน้า (t−1)",
      type: "ไร่",
    },
    {
      feature: "yield_mean_prev3_kg_per_rai",
      meaning: "ค่าเฉลี่ยผลผลิตต่อไร่จากข้อมูลย้อนหลังไม่เกิน 3 ฤดู",
      window: "t−1 ถึง t−3",
      type: "กก./ไร่",
    },
    {
      feature: "production_mean_prev3_tonnes",
      meaning: "ค่าเฉลี่ยปริมาณผลผลิตจริงย้อนหลังไม่เกิน 3 ฤดู",
      window: "t−1 ถึง t−3",
      type: "ตัน",
    },
  ];
  return (
    <div>
      <div className="soft-alert under">
        คำพยากรณ์ฤดู 2569/70 ใช้ A0 — Random Forest (ไม่แปลง Log) เท่านั้น
        ตัวเลือกบนหน้านี้เปลี่ยนผลประเมินย้อนหลัง ไม่ได้เปลี่ยน Forecast 2026
      </div>
      <section className="selection-summary section-margin">
        <div>
          <div className="selection-eyebrow">กำลังดูผลการประเมิน</div>
          <strong className="selection-model-name">{titleFull}</strong>
          <div className="selection-model-foot">
            {(s.target === "Production" ? "ปริมาณผลผลิตข้าว" : "ผลผลิตเฉลี่ยต่อไร่") +
              " · " +
              scope +
              " · ปี 2018–2023 · " +
              num(selected.n || 0) +
              " ตัวอย่าง"}
          </div>
        </div>
        <span className="model-tag">
          {s.variant === "A0"
            ? "โมเดลที่เลือกใช้งาน"
            : s.variant === "BASE"
              ? "วิธีอ้างอิง"
              : "โมเดลทดลองเปรียบเทียบ"}
        </span>
      </section>
      <div className="grid grid4 section-margin">
        {kpi("MAE", num(selected.MAE, 2), unit + " · ยิ่งต่ำยิ่งดี", "trending-down")}
        {kpi("RMSE", num(selected.RMSE, 2), unit + " · ยิ่งต่ำยิ่งดี", "activity")}
        {kpi(
          "R²",
          num(selected.R2, 4),
          "อาจติดลบได้ · ไม่ใช่เปอร์เซ็นต์ความแม่นยำ",
          "trending-up",
        )}
        {kpi(
          "Bias",
          num(selected.Bias, 2),
          unit + " · บวก = สูงกว่าจริง, ลบ = ต่ำกว่าจริง",
          "scale",
        )}
      </div>
      <section className="baseline-comparison section-margin">
        <span className="baseline-comparison-heading">
          {icon("git-compare", {
            size: 17,
          })}
          {" เทียบกับวิธีพื้นฐาน (Baseline)"}
        </span>
        <strong className="baseline-comparison-result">
          {improvementText}
        </strong>
        <div className="baseline-explain">
          Baseline (Persistence)
          ใช้ค่าผลผลิตจริงของอำเภอเดียวกันในปีก่อนหน้าเป็นคำพยากรณ์ปีถัดไป
          โดยทดสอบบนอำเภอ–ปีเดียวกับ A0–A3 ไม่ได้ใช้ค่าเฉลี่ยทั้งภาค
        </div>
      </section>
      <div className="grid grid65 section-margin">
        <section className="card">
          {cardTitle(
            "ความคลาดเคลื่อน (MAE) รายปี",
            "ปี 2018–2023 · เทียบ Baseline กับ " +
              fullModelName(comparisonVariant) +
              " · หน่วย " +
              unit,
          )}
          {lineChart(yearly, mainSeries, {
            compact: s.target === "Production",
            label: "MAE รายปีเทียบ Baseline",
            tipDigits: 2,
            tooltipUnit: unit,
          })}
        </section>
        <section className="card">
          {cardTitle(
            "ผลประเมิน Baseline และทุกโมเดล",
            "คลิกแถวเพื่อดูคะแนนและกราฟของวิธีนั้น",
          )}
          {simpleTable(
            [
              {
                name: "variant",
                label: "วิธีพยากรณ์ / โมเดล",
                render: function (r) {
                  return (
                    <span
                      className={
                        r.variant === s.variant
                          ? "metric-highlight"
                          : "model-cell-name"
                      }
                    >
                      {fullModelName(r.variant)}
                    </span>
                  );
                },
              },
              {
                name: "MAE",
                label: "MAE",
                num: true,
                render: function (r) {
                  return num(r.MAE, 2);
                },
              },
              {
                name: "RMSE",
                label: "RMSE",
                num: true,
                render: function (r) {
                  return num(r.RMSE, 2);
                },
              },
              {
                name: "R2",
                label: "R²",
                num: true,
                render: function (r) {
                  return num(r.R2, 3);
                },
              },
              {
                name: "Bias",
                label: "Bias",
                num: true,
                render: function (r) {
                  return num(r.Bias, 2);
                },
              },
            ],
            sum,
            (r) => onVariant(r.variant),
            function (r) {
              return r.variant === s.variant;
            },
          )}
          <div className="table-hint">
            {"ทุกวิธีใช้รายการประเมินชุดเดียวกัน (" +
              (s.target === "Production" ? "Production" : "Yield") +
              ") · เมื่อเลือกจังหวัด ระบบคำนวณคะแนนใหม่เฉพาะจังหวัดนั้น"}
          </div>
        </section>
      </div>
      <div className="grid grid65 section-margin">
        <section className="card">
          {cardTitle(
            "ค่าจริงเทียบกับค่าพยากรณ์",
            titleFull + " · " + scope + " · " + num(selectedRows) + " ตัวอย่าง",
          )}
          {scatter(s.modelPredictions)}
          <div className="caption">
            เส้นประแสดงค่าพยากรณ์เท่าค่าจริง · จุดยิ่งอยู่ใกล้เส้น ยิ่งผิดพลาดน้อย
          </div>
        </section>
        <section className="card">
          {cardTitle("เหตุผลที่เลือก A0", "สรุปจากการทดสอบย้อนหลังปี 2018–2023")}
          <div
            className="note-grid"
            style={{
              gridTemplateColumns: "1fr",
            }}
          >
            {note(
              "Production",
              "A2 ลด MAE จาก A0 ได้เพียงประมาณ 0.19% สำหรับผลรวมทุกจังหวัด และไม่ได้ชนะทุกปี",
            )}
            {note(
              "Yield",
              "A0 มี MAE และ RMSE ต่ำที่สุดในกลุ่ม A0–A3 จากผลรวมทุกจังหวัด",
            )}
            {note(
              "Log Target",
              "A1/A3 มี Bias ของ Production ติดลบมาก ไม่เหมาะเป็นตัวเลือกหลักในรอบนี้",
            )}
          </div>
          <div
            style={{
              marginTop: 14,
            }}
          >
            <a
              className="button outline small-button"
              href="/api/export/model-metrics-with-baseline.csv"
            >
              <span className="inline-action">
                {icon("download", {
                  size: 15,
                })}
                ดาวน์โหลดคะแนน Baseline และ A0–A3
              </span>
            </a>
          </div>
        </section>
      </div>
      <section className="card section-margin">
        {cardTitle(
          "โมเดล A0 ใช้ข้อมูลอะไรในการพยากรณ์?",
          "Model A ใช้ข้อมูลข้าวในอดีต 7 ตัวแปร (รวมข้อมูลจังหวัดและอำเภอ) · ไม่มีข้อมูลฝน CHIRPS ในการฝึก A0",
        )}
        <div className="feature-intro">
          ตัวอย่าง: หากทำนายผลผลิตปี 2026 ระบบใช้ข้อมูลข้าวของอำเภอเดียวกันจากปี 2025
          และค่าเฉลี่ยย้อนหลังในช่วงปี 2023–2025 ไม่ใช้ผลผลิตจริงของปี 2026 เป็นตัวแปร
        </div>
        {simpleTable(
          [
            {
              name: "feature",
              label: "ชื่อ Feature",
            },
            {
              name: "meaning",
              label: "ความหมาย",
            },
            {
              name: "window",
              label: "ช่วงเวลา",
            },
            {
              name: "type",
              label: "ประเภท / หน่วย",
            },
          ],
          featureRows,
        )}
        <div className="footnote">
          ข้อมูลย้อนหลังที่ขาดหายจะไม่ถูกสมมติว่าเป็นศูนย์:
          ขั้นเตรียมข้อมูลใช้ค่าเฉลี่ยย้อนหลังจากข้อมูลที่มีอยู่ และ Pipeline
          เติมค่าที่ขาดจากสถิติของชุดฝึกเท่านั้น อำเภอและจังหวัดถูกเข้ารหัสแบบ One-Hot ส่วน
          CHIRPS ใช้ใน Model B/C และหน้า Weather EDA แยกต่างหาก
        </div>
      </section>
      <section className="card section-margin">
        {cardTitle(
          "วิธีอ่านค่า MAE, RMSE, R² และ Bias",
          "คะแนนในหน้านี้เป็นการทดสอบย้อนหลัง ไม่ใช่ความแม่นยำที่รับประกันในอนาคต",
        )}
        <div className="note-grid">
          {note(
            "MAE",
            "ความผิดพลาดสัมบูรณ์เฉลี่ย เช่น MAE 8,000 ตัน หมายถึงพลาดโดยเฉลี่ย 8,000 ตันต่อหนึ่งรายการอำเภอ–ปี",
          )}
          {note("RMSE", "ให้ความสำคัญกับความผิดพลาดขนาดใหญ่มากกว่า MAE ยิ่งต่ำยิ่งดี")}
          {note(
            "R²",
            "เปรียบเทียบกับการใช้ค่าเฉลี่ยของค่าจริงในชุดประเมิน อาจมีค่าติดลบได้ และไม่ใช่เปอร์เซ็นต์ทำนายถูก",
          )}
          {note(
            "Bias",
            "ค่าเฉลี่ย (พยากรณ์ − จริง): บวกคือมีแนวโน้มทำนายสูงเกินจริง ลบคือต่ำเกินจริง ใกล้ศูนย์เป็นกลางกว่า",
          )}
        </div>
      </section>
    </div>
  );
}
