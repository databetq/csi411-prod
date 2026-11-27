import { COLOR, num } from "../format";
import { cardTitle, ranks, simpleTable } from "../components";
import { lineChart } from "../charts";
export default function Weather({ s }) {
  return (
    <div>
      <div className="soft-alert under">
        ข้อมูลฝน CHIRPS เป็นปริมาณฝนช่วงพฤษภาคม–สิงหาคม ปี 2012–2025
        กราฟแสดงค่าเฉลี่ยในพื้นที่ที่เลือก ไม่ใช่ปริมาณฝนรวมทั้งภาค
        และไม่สามารถใช้สรุปความสัมพันธ์เชิงสาเหตุได้
      </div>
      <div className="grid grid65 section-margin">
        <section className="card">
          {cardTitle("ฝนสะสม พ.ค.–ส.ค. รายปี", "ค่าเฉลี่ยระดับอำเภอ หน่วยมิลลิเมตร")}
          {lineChart(
            s.weatherYearly,
            [
              {
                key: "mean_rain_mm",
                label: "ฝนเฉลี่ย (มม.)",
                color: COLOR.blue,
              },
            ],
            {
              label: "CHIRPS mean May to August rainfall",
            },
          )}
        </section>
        <section className="card">
          {cardTitle("ค่าเฉลี่ยฝนรายเดือน", "เฉลี่ยพื้นที่ที่เลือก ตลอดปี 2012–2025")}
          {ranks(
            (function () {
              const keys = [
                ["may_mm", "พฤษภาคม"],
                ["jun_mm", "มิถุนายน"],
                ["jul_mm", "กรกฎาคม"],
                ["aug_mm", "สิงหาคม"],
              ];
              return keys.map(function (k) {
                return {
                  name: k[1],
                  millimeters:
                    s.weatherYearly.reduce(function (acc, r) {
                      return acc + Number(r[k[0]] || 0);
                    }, 0) / (s.weatherYearly.length || 1),
                };
              });
            })(),
            "name",
            "millimeters",
            4,
            "linear-gradient(90deg,#5c9bc2,#2c6a96)",
            "mm",
          )}
          <div className="caption">
            แถบแสดงค่าเฉลี่ยรายเดือน (มม.) ไม่ใช่ค่าฝนรายวัน
          </div>
        </section>
      </div>
      <section className="card section-margin">
        {cardTitle("ตารางฝนรายปี", "CHIRPS v3 · ค่าเฉลี่ยอำเภอ–ปี")}
        {simpleTable(
          [
            {
              name: "year",
              label: "ปี",
            },
            {
              name: "n_districts",
              label: "รายการอำเภอ",
              num: true,
            },
            {
              name: "mean_rain_mm",
              label: "ฝนสะสมเฉลี่ย (มม.)",
              num: true,
              render: function (r) {
                return num(r.mean_rain_mm, 1);
              },
            },
            {
              name: "min_rain_mm",
              label: "ต่ำสุด (มม.)",
              num: true,
              render: function (r) {
                return num(r.min_rain_mm, 1);
              },
            },
            {
              name: "max_rain_mm",
              label: "สูงสุด (มม.)",
              num: true,
              render: function (r) {
                return num(r.max_rain_mm, 1);
              },
            },
          ],
          s.weatherYearly,
        )}
      </section>
    </div>
  );
}
