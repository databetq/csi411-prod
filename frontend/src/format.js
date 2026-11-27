const COLOR = {
  green: "#2e8966",
  teal: "#50b394",
  blue: "#4f82be",
  orange: "#da9e58",
  gray: "#bbc9bd",
};
function num(n, d) {
  if (n === null || n === undefined || !isFinite(Number(n))) return "—";
  return Number(n).toLocaleString("th-TH", {
    minimumFractionDigits: d || 0,
    maximumFractionDigits: d || 0,
  });
}
function formatTonnes(n) {
  if (n === null || n === undefined)
    return {
      value: "—",
      unit: "ตัน",
    };
  return Number(n) >= 1000000
    ? {
        value: num(Number(n) / 1000000, 2),
        unit: "ล้านตัน",
      }
    : {
        value: num(n, 0),
        unit: "ตัน",
      };
}
function tonnesText(n) {
  const f = formatTonnes(n);
  return f.value + " " + f.unit;
}
const MODEL_NAMES = {
  BASE: "ใช้ค่าจริงของปีก่อนทำนาย (Persistence)",
  A0: "Random Forest (ไม่แปลง Log)",
  A1: "Random Forest + Log Target",
  A2: "Gradient Boosting",
  A3: "Gradient Boosting + Log Target",
};
function fullModelName(code) {
  return code + " — " + MODEL_NAMES[code];
}
function pct(n) {
  return num(n, 1) + "%";
}
export {
  COLOR,
  MODEL_NAMES,
  num,
  formatTonnes,
  tonnesText,
  fullModelName,
  pct,
};
