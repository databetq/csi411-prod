import { icon } from "./icons";
import { num, tonnesText } from "./format";
function field(label, value, values, fn, emptyLabel) {
  return (
    <div className="field">
      <label>{label}</label>
      <select
        className="select"
        value={value}
        onChange={function (e) {
          fn(e.target.value);
        }}
      >
        {(emptyLabel !== undefined
          ? [
              <option key="all" value="">
                {emptyLabel}
              </option>,
            ]
          : []
        ).concat(
          values.map(function (v) {
            const val = typeof v === "string" ? v : v.value;
            const lbl = typeof v === "string" ? v : v.label;
            return (
              <option key={val} value={val}>
                {lbl}
              </option>
            );
          }),
        )}
      </select>
    </div>
  );
}
function cardTitle(title, sub, right) {
  return (
    <div className="card-head">
      <div>
        <h3 className="card-title">{title}</h3>
        {sub ? <div className="card-subtitle">{sub}</div> : null}
      </div>
      {right || null}
    </div>
  );
}
function kpi(title, val, foot, iconName, warn) {
  function tilt(event) {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const card = event.currentTarget;
    const rect = card.getBoundingClientRect();
    const horizontal = (event.clientX - rect.left) / rect.width - 0.5;
    const vertical = (event.clientY - rect.top) / rect.height - 0.5;
    card.style.setProperty("--tilt-x", -vertical * 8 + "deg");
    card.style.setProperty("--tilt-y", horizontal * 8 + "deg");
    card.dataset.tilting = "true";
  }

  function reset({ currentTarget }) {
    currentTarget.style.removeProperty("--tilt-x");
    currentTarget.style.removeProperty("--tilt-y");
    delete currentTarget.dataset.tilting;
  }
  return (
    <div className={"card kpi metric-depth" + (warn ? " warning" : "")}
      onPointerMove={tilt} onPointerLeave={reset}>
      <span className="kpi-icon">{icon(iconName)}</span>
      <div className="kpi-label">{title}</div>
      <div className="kpi-value">{val}</div>
      <div className="kpi-foot">{foot}</div>
    </div>
  );
}
function note(t, desc) {
  return (
    <div className="note">
      <div className="note-head">{t}</div>
      <div className="note-desc">{desc}</div>
    </div>
  );
}
function empty(t) {
  return <div className="zero-note">{t || "ไม่มีข้อมูลในตัวกรองนี้"}</div>;
}
function ranks(data, labelKey, valueKey, maxRows, color, mode) {
  if (!data || !data.length) return empty();
  const arr = data.slice(0, maxRows || 8);
  const max =
    Math.max.apply(
      null,
      arr.map(function (r) {
        return Number(r[valueKey] || 0);
      }),
    ) || 1;
  return (
    <div>
      {arr.map(function (r, i) {
        return (
          <div className="rank" key={r[labelKey] + i}>
            <div className="rank-name" title={r[labelKey]}>
              {r[labelKey]}
            </div>
            <div className="rank-bar-container">
              <div
                className="rank-bar"
                style={{
                  width: (100 * (r[valueKey] || 0)) / max + "%",
                  background: color || undefined,
                }}
              />
            </div>
            <div className="rank-number">
              {mode === "mm"
                ? num(r[valueKey], 0) + " มม."
                : tonnesText(r[valueKey])}
            </div>
          </div>
        );
      })}
    </div>
  );
}
function simpleTable(headers, records, rowFn, highlightFn) {
  if (!records || !records.length) return empty();
  const header = (
    <thead>
      <tr>
        {headers.map(function (col) {
          return (
            <th key={col.name} className={col.num ? "numeric" : ""}>
              {col.label}
            </th>
          );
        })}
      </tr>
    </thead>
  );
  const body = (
    <tbody>
      {records.map(function (r, i) {
        const cells = headers.map(function (col) {
          return (
            <td key={col.name} className={col.num ? "numeric" : ""}>
              {col.render ? col.render(r) : r[col.name]}
            </td>
          );
        });
        return (
          <tr
            key={i}
            className={
              (rowFn ? "row-click " : "") +
              (highlightFn && highlightFn(r) ? "row-selected" : "")
            }
            onClick={
              rowFn
                ? function () {
                    rowFn(r);
                  }
                : undefined
            }
          >
            {cells}
          </tr>
        );
      })}
    </tbody>
  );
  return (
    <div className="table-wrap">
      <table className="table">
        {header}
        {body}
      </table>
    </div>
  );
}
export { field, cardTitle, kpi, note, empty, ranks, simpleTable };
