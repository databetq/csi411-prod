import { Component } from "react";
import { api } from "./api";
import { field } from "./components";
import { geomPaths } from "./forecastMap";
import { MODEL_NAMES, fullModelName } from "./format";
import { icon } from "./icons";
import { NAV, TITLES } from "./navigation";
import Overview from "./pages/Overview";
import Forecast from "./pages/Forecast";
import Model from "./pages/Model";
import Weather from "./pages/Weather";
import Quality from "./pages/Quality";
import districtsUrl from "../assets/districts_simplified.geojson?url";

const MOBILE_LABELS = {
  overview: "ภาพรวม",
  forecast: "Forecast",
  model: "โมเดล",
  weather: "CHIRPS",
  quality: "ข้อมูล",
};
const YEARS = Array.from({ length: 14 }, (_, i) => ({
  value: String(2025 - i),
  label: 2025 - i + " / " + (2568 - i),
}));
const TARGETS = [
  { value: "Production", label: "ปริมาณผลผลิต (ตัน)" },
  { value: "Yield", label: "ผลผลิตเฉลี่ยต่อไร่ (กก./ไร่)" },
];
const VARIANTS = Object.keys(MODEL_NAMES).map((value) => ({
  value,
  label: fullModelName(value),
}));

export default class Dashboard extends Component {
  state = {
    page: "overview",
    year: 2025,
    province: "",
    target: "Production",
    variant: "A0",
    trendMetric: "yield",
    trendExpanded: false,
    search: "",
    selectedKey: "",
    selectedDetail: null,
    inference: null,
    inferencePending: false,
    inferenceError: "",
    loading: true,
    error: "",
    filters: { provinces: [] },
    meta: null,
    geoPaths: [],
  };
  request = 0;
  districtRequest = 0;

  async componentDidMount() {
    try {
      const [filters, meta, geo] = await Promise.all([
        api("filters"),
        api("meta"),
        fetch(districtsUrl).then((response) => {
          if (!response.ok)
            throw new Error("โหลดแผนที่ไม่สำเร็จ: " + response.status);
          return response.json();
        }),
      ]);
      this.setState({ filters, meta, geoPaths: geomPaths(geo) }, this.refresh);
    } catch (error) {
      this.setState({ error: String(error), loading: false });
    }
  }

  refresh = async () => {
    const { year, province, target, variant } = this.state;
    const request = ++this.request;
    this.setState({ loading: true, error: "" });
    try {
      const q = { province };
      const [
        overview,
        trend,
        provinceRanking,
        forecastSummary,
        forecastProvinces,
        forecastDistricts,
        modelSummary,
        modelYearly,
        modelPredictions,
        weatherYearly,
        quality,
      ] = await Promise.all([
        api("overview", { year, province }),
        api("trend", q),
        api("province-ranking", { year }),
        api("forecast/summary", q),
        api("forecast/provinces"),
        api("forecast/districts", { province, limit: 400 }),
        api("model/summary", { target, province }),
        api("model/yearly", { target, province }),
        api("model/predictions", { target, variant, province, limit: 2500 }),
        api("weather/yearly", q),
        api("quality/summary", { year, province }),
      ]);
      if (request !== this.request) return;
      this.setState({
        overview,
        trend,
        provinceRanking,
        forecastSummary,
        forecastProvinces,
        forecastDistricts,
        modelSummary,
        modelYearly,
        modelPredictions,
        weatherYearly,
        quality,
        loading: false,
      });
    } catch (error) {
      if (request === this.request)
        this.setState({ error: String(error), loading: false });
    }
  };

  updateFilters = (values) =>
    this.setState({ ...values, loading: true }, this.refresh);
  selectPage = (page) => this.updateFilters({ page });

  changeProvince = (province) => {
    this.districtRequest++;
    this.updateFilters({
      province,
      selectedKey: "",
      selectedDetail: null,
      inference: null,
      inferencePending: false,
      inferenceError: "",
    });
  };

  chooseDistrict = async (selectedKey) => {
    const request = ++this.districtRequest;
    this.setState({
      selectedKey,
      selectedDetail: null,
      inference: null,
      inferencePending: false,
      inferenceError: "",
    });
    try {
      const selectedDetail = await api("forecast/district", {
        district_key: selectedKey,
      });
      if (request === this.districtRequest) this.setState({ selectedDetail });
    } catch (error) {
      if (request === this.districtRequest)
        this.setState({ error: String(error) });
    }
  };

  verify = async () => {
    const { selectedKey, selectedDetail, inferencePending } = this.state;
    if (!selectedKey || selectedDetail?.status !== "forecast_available" || inferencePending) return;
    const request = this.districtRequest;
    this.setState({ inferencePending: true, inferenceError: "", inference: null });
    try {
      const inference = await api(
        "inference/2026/" + encodeURIComponent(selectedKey),
        {},
        { method: "POST" },
      );
      this.setState(() => request === this.districtRequest
        ? { inference, inferencePending: false }
        : null);
    } catch (error) {
      this.setState(() => request === this.districtRequest
        ? { inferenceError: "ไม่สามารถคำนวณใหม่ได้: " + error.message, inferencePending: false }
        : null);
    }
  };

  renderFilters() {
    const { page, province, filters, year, target, variant } = this.state;
    return (
      <div className="filters">
        {field(
          "จังหวัด",
          province,
          filters.provinces,
          this.changeProvince,
          "ทุกจังหวัด",
        )}
        {(page === "overview" || page === "quality") &&
          field("ปีเพาะปลูก", String(year), YEARS, (value) =>
            this.updateFilters({ year: Number(value) }),
          )}
        {page === "model" && (
          <>
            {field("ค่าที่ต้องการประเมิน", target, TARGETS, (value) =>
              this.updateFilters({ target: value }),
            )}
            {field("เลือกวิธีพยากรณ์เพื่อดูผล", variant, VARIANTS, (value) =>
              this.updateFilters({ variant: value }),
            )}
          </>
        )}
      </div>
    );
  }

  renderPage() {
    const s = this.state;
    if (s.loading)
      return <div className="loading">กำลังอ่านข้อมูลผ่าน FastAPI…</div>;
    if (!s.overview) return null;
    switch (s.page) {
      case "overview":
        return (
          <Overview
            s={s}
            onTrendMetric={(trendMetric) => this.setState({ trendMetric })}
            onToggleTrend={() =>
              this.setState(({ trendExpanded }) => ({
                trendExpanded: !trendExpanded,
              }))
            }
            onForecast={() => this.selectPage("forecast")}
          />
        );
      case "forecast":
        return (
          <Forecast
            s={s}
            geoPaths={s.geoPaths}
            onDistrict={this.chooseDistrict}
            onVerify={this.verify}
            onSearch={(search) => this.setState({ search })}
          />
        );
      case "model":
        return (
          <Model
            s={s}
            onVariant={(variant) => this.updateFilters({ variant })}
          />
        );
      case "weather":
        return <Weather s={s} />;
      case "quality":
        return <Quality s={s} />;
      default:
        return null;
    }
  }

  render() {
    const { page, filters, error } = this.state;
    return (
      <div className="layout">
        <aside className="sidebar">
          <div className="brand">
            <div className="brand-icon">{icon("sprout", { size: 25 })}</div>
            <div>
              <div className="brand-title">RICE NE</div>
              <div className="brand-sub">INTELLIGENCE</div>
            </div>
          </div>
          <div className="nav-title">เมนูหลัก</div>
          <nav className="nav">
            {NAV.map(([key, name, label]) => (
              <button
                key={key}
                className={"nav-item" + (page === key ? " active" : "")}
                onClick={() => this.selectPage(key)}
              >
                <span className="nav-icon">{icon(name, { size: 19 })}</span>
                <span>{label}</span>
              </button>
            ))}
          </nav>
          <div className="side-spacer" />
          <div className="side-model">
            <div className="small-head">โมเดลที่ใช้คาดการณ์</div>
            <div className="model-name">A0 · Random Forest</div>
            <div className="model-note">ตรวจสอบย้อนหลัง 6 ปี (2018–2023)</div>
          </div>
          <div className="side-foot">โครงการวิจัย · 20 จังหวัด</div>
        </aside>
        <main className="main">
          <header className="topbar">
            <div>
              <div className="crumbs">ข้าวนาปี / ภาคตะวันออกเฉียงเหนือ</div>
              <h1 className="page-title">{TITLES[page]}</h1>
            </div>
            <div className="header-right">
              <span className="small-year">ฤดู 2569/70</span>
              <span className="ready-pill">
                <span className="inline-action">
                  {icon("check-circle-2", { size: 15 })}โมเดล A0 พร้อมใช้งาน
                </span>
              </span>
            </div>
          </header>
          {filters.provinces.length > 0 && this.renderFilters()}
          {error && <div className="error">{error}</div>}
          {this.renderPage()}
          <footer className="footer">
            <span>
              Rice NE Intelligence · สร้างจากข้อมูลวิจัยย้อนหลัง ไม่ใช่การรับประกันผลผลิต
            </span>
            <span>A0 / Dashboard v4 · 2026</span>
          </footer>
        </main>
        <nav className="mobile-nav">
          {NAV.map(([key, name]) => (
            <button
              key={key}
              className={page === key ? "active" : ""}
              onClick={() => this.selectPage(key)}
            >
              <span className="nav-mobile-icon">
                {icon(name, { size: 19 })}
              </span>
              <span>{MOBILE_LABELS[key]}</span>
            </button>
          ))}
        </nav>
      </div>
    );
  }
}
