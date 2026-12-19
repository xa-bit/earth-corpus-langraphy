"use strict";

const PALETTE = ["#2E90FA", "#12B76A", "#7A5AF8", "#F79009", "#0E9384", "#DD2590", "#4E5BA6", "#667085"];

function escapeXml(value) {
  return String(value ?? "").replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[c]));
}

function truncate(value, max) {
  const s = String(value ?? "");
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}

function barChartSvg({ title, items = [], width = 760, height = 320, color = "#2E90FA", emptyText = "No data yet" }) {
  const clean = items.filter((x) => x && x.label != null).map((x) => ({ label: String(x.label), value: Math.max(0, Number(x.value) || 0) }));
  const left = 210;
  const top = 52;
  const right = 42;
  const bottom = 26;
  const plotW = Math.max(80, width - left - right);
  const plotH = Math.max(60, height - top - bottom);
  const max = Math.max(1, ...clean.map((x) => x.value));
  const rowH = clean.length ? Math.min(28, plotH / clean.length) : 0;
  const bars = [];
  clean.forEach((item, i) => {
    const y = top + i * rowH;
    const w = Math.round((item.value / max) * plotW);
    bars.push(
      `<text x="${left - 10}" y="${y + rowH / 2 + 4}" text-anchor="end" font-family="Arial, sans-serif" font-size="12" fill="#344054">${escapeXml(truncate(item.label, 30))}</text>`,
      `<rect x="${left}" y="${y + 3}" width="${Math.max(1, w)}" height="${Math.max(6, rowH - 8)}" rx="3" fill="${color}"/>`,
      `<text x="${left + w + 6}" y="${y + rowH / 2 + 4}" font-family="Arial, sans-serif" font-size="11" fill="#475467">${item.value}</text>`
    );
  });
  const empty = clean.length
    ? ""
    : `<text x="${width / 2}" y="${height / 2}" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" fill="#98A2B3">${escapeXml(emptyText)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
  <rect width="${width}" height="${height}" fill="#FFFFFF"/>
  <text x="${width / 2}" y="26" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="#101828">${escapeXml(title)}</text>
  ${bars.join("\n  ")}
  ${empty}
</svg>
`;
}

module.exports = { barChartSvg, PALETTE, escapeXml };
