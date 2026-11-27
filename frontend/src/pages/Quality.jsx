import { num } from "../format";
import { cardTitle, kpi, note } from "../components";
export default function Quality({ s }) {
  const q = s.quality || {};
  return (
    <div>
      <div className="grid grid4">
        {kpi(
          "ข้อมูลที่รายงาน",
          num(q.rows_total),
          "รายการระดับอำเภอ–ปีในตัวกรอง",
          "database",
        )}
        {kpi(
          "รายการที่ควรตรวจสอบ",
          num(q.flagged_rows),
          "รายการที่ควรตรวจสอบ ไม่ได้แปลว่าผิดทุกแถว",
          "circle-alert",
          q.flagged_rows > 0,
        )}
        {kpi(
          "ข้อมูลผลผลิตต่อไร่ที่ขาด",
          num(q.missing_yield),
          "รายการที่ไม่มี Yield จริง",
          "help-circle",
        )}
        {kpi("อำเภอที่พบในตัวกรอง", num(q.districts), "อำเภอไม่ซ้ำ", "map-pin")}
      </div>
      <div className="grid grid2 section-margin">
        <section className="card">
          {cardTitle(
            "กติกาการใช้ข้อมูล",
            "ป้องกัน Data Leakage และการนำผลพยากรณ์ไปตีความเกินจริง",
          )}
          <div
            className="note-grid"
            style={{
              gridTemplateColumns: "1fr",
            }}
          >
            {note(
              "การป้องกันข้อมูลรั่วไหล",
              "ไม่ใช้ผลผลิตจริงหรือพื้นที่เก็บเกี่ยวจริงของปีที่กำลังพยากรณ์เป็น Feature",
            )}
            {note(
              "การแบ่งข้อมูลตามเวลา",
              "ประเมินแบบ Nested Rolling 2018–2023; ผลตัวเลขย้อนหลังอ้างอิงข้อมูลฉบับปรับปรุง",
            )}
            {note(
              "ข้อมูลที่ควรตรวจสอบ",
              "ใช้เพื่อวิเคราะห์คุณภาพข้อมูลเท่านั้น ไม่ใส่ Flag ของปีเป้าหมายในโมเดล",
            )}
            {note(
              "ความครบถ้วนของผลคาดการณ์",
              "ปี 2026 มีค่าพยากรณ์ 316/322 อำเภอ ไม่เติม 6 อำเภอด้วยศูนย์",
            )}
          </div>
        </section>
        <section className="card">
          {cardTitle("แหล่งที่มาและเวอร์ชัน", "สำหรับอธิบายในการนำเสนอ")}
          <div className="tag-row">
            {[
              "ข้อมูลข้าวนาปีระดับอำเภอ",
              "14 ฤดูเพาะปลูก",
              "CHIRPS v3",
              "Random Forest A0",
              "ตรวจสอบย้อนหลัง 2018–2023",
              "FastAPI + SQLite",
              "React",
            ].map(function (x) {
              return (
                <span key={x} className="tag">
                  {x}
                </span>
              );
            })}
          </div>
          <div className="section-margin">
            <div className="area-subheading">Forecast A0 ฉบับสร้างซ้ำได้</div>
            <div className="caption">{s.meta.model_version}</div>
            <div className="area-subheading section-margin">ข้อมูลอ้างอิง</div>
            <div className="caption">
              แหล่งข้อมูลข้าว ณ 30 ต.ค. 2026 • พยากรณ์ออก 25 พ.ย. 2026 • ไม่ใช่
              Point-in-time Forecast วันที่ 1 ต.ค.
            </div>
            <div className="area-subheading section-margin">แบบจำลอง</div>
            <div className="caption">
              A0 Random Forest 120 trees / minimum leaf 20 / seed 42 • มีไฟล์
              Pipeline ที่โหลดใช้งานได้และรองรับ inference
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
