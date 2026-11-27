import { createElement } from "react";
const P = {
  "layout-dashboard": [
    [
      "rect",
      {
        x: 3,
        y: 3,
        width: 7,
        height: 9,
        rx: 1,
      },
    ],
    [
      "rect",
      {
        x: 14,
        y: 3,
        width: 7,
        height: 5,
        rx: 1,
      },
    ],
    [
      "rect",
      {
        x: 14,
        y: 12,
        width: 7,
        height: 9,
        rx: 1,
      },
    ],
    [
      "rect",
      {
        x: 3,
        y: 16,
        width: 7,
        height: 5,
        rx: 1,
      },
    ],
  ],
  "chart-no-axes-combined": [
    [
      "path",
      {
        d: "M3 3v18h18",
      },
    ],
    [
      "path",
      {
        d: "m7 16 4-4 4 3 5-7",
      },
    ],
    [
      "path",
      {
        d: "M17 8h3v3",
      },
    ],
  ],
  "bar-chart-3": [
    [
      "path",
      {
        d: "M3 3v18h18",
      },
    ],
    [
      "path",
      {
        d: "M8 16v-5",
      },
    ],
    [
      "path",
      {
        d: "M13 16V7",
      },
    ],
    [
      "path",
      {
        d: "M18 16v-8",
      },
    ],
  ],
  map: [
    [
      "path",
      {
        d: "m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z",
      },
    ],
    [
      "path",
      {
        d: "M9 3v15",
      },
    ],
    [
      "path",
      {
        d: "M15 6v15",
      },
    ],
  ],
  "map-pinned": [
    [
      "path",
      {
        d: "m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z",
      },
    ],
    [
      "path",
      {
        d: "M9 3v15",
      },
    ],
    [
      "path",
      {
        d: "M15 6v15",
      },
    ],
    [
      "circle",
      {
        cx: 12,
        cy: 10,
        r: 1.7,
      },
    ],
  ],
  "cloud-rain": [
    [
      "path",
      {
        d: "M20 16.5A4.5 4.5 0 0 0 18 8h-1.3A6 6 0 0 0 5 10a4 4 0 0 0 0 8h2",
      },
    ],
    [
      "path",
      {
        d: "M10 17v3",
      },
    ],
    [
      "path",
      {
        d: "M15 17v3",
      },
    ],
  ],
  "shield-check": [
    [
      "path",
      {
        d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
      },
    ],
    [
      "path",
      {
        d: "m9 12 2 2 4-4",
      },
    ],
  ],
  sprout: [
    [
      "path",
      {
        d: "M12 22v-9",
      },
    ],
    [
      "path",
      {
        d: "M12 13C5 13 4 9 4 4c5 0 8 2 8 9",
      },
    ],
    [
      "path",
      {
        d: "M12 17c0-5 3-8 8-8 0 5-3 8-8 8",
      },
    ],
  ],
  wheat: [
    [
      "path",
      {
        d: "M12 22V9",
      },
    ],
    [
      "path",
      {
        d: "M8 10 5 7",
      },
    ],
    [
      "path",
      {
        d: "M16 10 19 7",
      },
    ],
    [
      "path",
      {
        d: "M8 15 5 12",
      },
    ],
    [
      "path",
      {
        d: "M16 15 19 12",
      },
    ],
    [
      "path",
      {
        d: "M12 9C8 9 8 5 12 2c4 3 4 7 0 7",
      },
    ],
  ],
  "trending-up": [
    [
      "path",
      {
        d: "m3 17 6-6 4 4 8-8",
      },
    ],
    [
      "path",
      {
        d: "M15 7h6v6",
      },
    ],
  ],
  "trending-down": [
    [
      "path",
      {
        d: "m3 7 6 6 4-4 8 8",
      },
    ],
    [
      "path",
      {
        d: "M15 17h6v-6",
      },
    ],
  ],
  "map-pin": [
    [
      "path",
      {
        d: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z",
      },
    ],
    [
      "circle",
      {
        cx: 12,
        cy: 10,
        r: 2.5,
      },
    ],
  ],
  "circle-alert": [
    [
      "circle",
      {
        cx: 12,
        cy: 12,
        r: 10,
      },
    ],
    [
      "path",
      {
        d: "M12 8v4",
      },
    ],
    [
      "path",
      {
        d: "M12 16h.01",
      },
    ],
  ],
  "check-circle-2": [
    [
      "circle",
      {
        cx: 12,
        cy: 12,
        r: 10,
      },
    ],
    [
      "path",
      {
        d: "m8 12 3 3 5-5",
      },
    ],
  ],
  activity: [
    [
      "path",
      {
        d: "M22 12h-4l-3 9L9 3l-3 9H2",
      },
    ],
  ],
  scale: [
    [
      "path",
      {
        d: "m16 16 3-8 3 8",
      },
    ],
    [
      "path",
      {
        d: "m2 16 3-8 3 8",
      },
    ],
    [
      "path",
      {
        d: "M5 8h14",
      },
    ],
    [
      "path",
      {
        d: "M12 3v18",
      },
    ],
    [
      "path",
      {
        d: "M8 21h8",
      },
    ],
  ],
  "help-circle": [
    [
      "circle",
      {
        cx: 12,
        cy: 12,
        r: 10,
      },
    ],
    [
      "path",
      {
        d: "M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4",
      },
    ],
    [
      "path",
      {
        d: "M12 17h.01",
      },
    ],
  ],
  database: [
    [
      "ellipse",
      {
        cx: 12,
        cy: 5,
        rx: 9,
        ry: 3,
      },
    ],
    [
      "path",
      {
        d: "M3 5v14a9 3 0 0 0 18 0V5",
      },
    ],
    [
      "path",
      {
        d: "M3 12a9 3 0 0 0 18 0",
      },
    ],
  ],
  download: [
    [
      "path",
      {
        d: "M12 3v12",
      },
    ],
    [
      "path",
      {
        d: "m7 10 5 5 5-5",
      },
    ],
    [
      "path",
      {
        d: "M5 17v4h14v-4",
      },
    ],
  ],
  "arrow-right": [
    [
      "path",
      {
        d: "M5 12h14",
      },
    ],
    [
      "path",
      {
        d: "m13 6 6 6-6 6",
      },
    ],
  ],
  info: [
    [
      "circle",
      {
        cx: 12,
        cy: 12,
        r: 10,
      },
    ],
    [
      "path",
      {
        d: "M12 11v6",
      },
    ],
    [
      "path",
      {
        d: "M12 7h.01",
      },
    ],
  ],
  layers: [
    [
      "path",
      {
        d: "m12 2 9 5-9 5-9-5 9-5Z",
      },
    ],
    [
      "path",
      {
        d: "m3 12 9 5 9-5",
      },
    ],
    [
      "path",
      {
        d: "m3 17 9 5 9-5",
      },
    ],
  ],
  "chevron-down": [
    [
      "path",
      {
        d: "m6 9 6 6 6-6",
      },
    ],
  ],
  "chevron-up": [
    [
      "path",
      {
        d: "m18 15-6-6-6 6",
      },
    ],
  ],
  "git-compare": [
    [
      "circle",
      {
        cx: 6,
        cy: 5,
        r: 2,
      },
    ],
    [
      "circle",
      {
        cx: 18,
        cy: 19,
        r: 2,
      },
    ],
    [
      "path",
      {
        d: "M6 7v7a4 4 0 0 0 4 4h6",
      },
    ],
    [
      "path",
      {
        d: "M18 17V10a4 4 0 0 0-4-4H8",
      },
    ],
  ],
  check: [
    [
      "path",
      {
        d: "m5 12 4 4L19 6",
      },
    ],
  ],
};
export function icon(name, opts) {
  const h = createElement,
    nodes = P[name] || P["info"];
  opts = opts || {};
  const props = {
    className: "lucide-icon " + (opts.className || ""),
    width: opts.size || 19,
    height: opts.size || 19,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.85,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    focusable: "false",
  };
  if (opts.title) props["aria-label"] = opts.title;
  return h(
    "svg",
    props,
    nodes.map(function (n, i) {
      return h(
        n[0],
        Object.assign(
          {
            key: i,
          },
          n[1],
        ),
      );
    }),
  );
}
