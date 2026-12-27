#!/usr/bin/env node
"use strict";

/**
 * English display overlay for the imported workflow-graphy pages.
 *
 * The upstream graphy generator writes Chinese labels. This helper translates
 * every visible Chinese text segment with a reviewed glossary map, applies a
 * few manual shorter labels for SVG boxes, switches the document language to
 * English and injects a small SVG fitter so longer English words stay inside
 * the original node rectangles. It is idempotent and used both by
 * import-local-graphy.js and render-workflow-diagram.js.
 *
 * The authored block-QA pages are already English. They are included in the
 * default target list so the same pass also guards them against a regression;
 * workflow-block-qa.html marks its native, verified SVG layout with
 * data-graphy-en-fit="native", which skips the legacy auto-shrink fitter.
 */

const fs = require("fs");
const path = require("path");

const MAP_FILE = path.join(__dirname, "graphy-i18n-en.json");
const SEG_RE = /[^<>"'\n]*[\u4e00-\u9fff][^<>"'\n]*/g;
const OVERRIDES = [
  ["Counterexamples may be constructed only after the answer is accepted", "Counterexamples are built only after the answer is accepted"],
  ["Counterexamples are constructed only after the answer is accepted", "Counterexamples are built only after the answer is accepted"],
  ["Counterexample then goes through answer / identification evaluation / necessary correction", "Counterexample answers are judged and corrected"],
  ["Source text on the left, generated info on the right; narrative role → logic chain → nine artifacts, alternating highlight / MathML / placeholder", "Source on top; generated info collapsed below per section · narrative role → logic chain → nine artifacts · alternating highlight / MathML / placeholder"],
  ["Prerequisite · Chunk Knowledge Points", "Prerequisite · Chunk Knowledge"],
];

const FIT_SCRIPT = `<script data-graphy-en-fit="1">
(function () {
  function fitSvgLabels() {
    document.querySelectorAll("svg").forEach(function (svg) {
      var rects = [];
      svg.querySelectorAll("rect").forEach(function (r) {
        if (r.closest("defs")) return;
        try { var b = r.getBBox(); if (b.width >= 48 && b.height >= 22) rects.push(b); } catch (e) {}
      });
      svg.querySelectorAll("text").forEach(function (t) {
        try {
          var b = t.getBBox();
          if (!b.width || !b.height) return;
          var cx = b.x + b.width / 2, cy = b.y + b.height / 2, host = null;
          rects.forEach(function (r) {
            if (cx >= r.x && cx <= r.x + r.width && cy >= r.y && cy <= r.y + r.height) {
              if (!host || r.width * r.height < host.width * host.height) host = r;
            }
          });
          if (!host) return;
          var maxW = host.width - Math.max(12, host.width * 0.07) * 2;
          var cur = parseFloat(t.getAttribute("font-size") || window.getComputedStyle(t).fontSize) || 16;
          if (b.width > maxW && cur > 9.6) {
            t.setAttribute("font-size", Math.max(9.6, cur * maxW / b.width).toFixed(2));
          }
        } catch (e) {}
      });
    });
  }
  if (document.readyState === "complete") fitSvgLabels();
  else window.addEventListener("load", fitSvgLabels);
})();
</script>
`;

function localizeHtml(html, { injectSvgFit = true } = {}) {
  const map = JSON.parse(fs.readFileSync(MAP_FILE, "utf8"));
  let out = String(html).replace(SEG_RE, (segment) => {
    const body = segment.trim();
    if (!body || !map[body]) return segment;
    const lead = segment.slice(0, segment.indexOf(body));
    const trail = segment.slice(segment.indexOf(body) + body.length);
    return lead + map[body] + trail;
  });
  for (const [from, to] of OVERRIDES) out = out.split(from).join(to);
  out = out.replace(/<html lang="[^"]*">/i, '<html lang="en">');
  if (injectSvgFit && !out.includes("data-graphy-en-fit") && /<svg[\s>]/.test(out)) {
    out = out.replace("</body>", `${FIT_SCRIPT}</body>`);
  }
  return out;
}

function localizeGraphyFiles(files) {
  let changed = 0;
  for (const file of files) {
    if (!fs.existsSync(file)) continue;
    const before = fs.readFileSync(file, "utf8");
    const after = localizeHtml(before);
    if (after !== before) { fs.writeFileSync(file, after, "utf8"); changed++; }
    const remaining = (after.match(/[\u4e00-\u9fff]/g) || []).length;
    if (remaining) console.warn(`localize-graphy: ${remaining} untranslated Chinese character(s) remain in ${path.basename(file)}`);
  }
  return changed;
}

module.exports = { localizeHtml, localizeGraphyFiles };

if (require.main === module) {
  const target = path.resolve(process.argv[2] || path.join(__dirname, "..", "src", "web", "public", "graphy", "output"));
  const files = ["workflow.html", "workflow-within.html", "workflow-cross.html", "workflow-logic-first.html", "workflow-block-qa.html"].map((f) => path.join(target, f));
  console.log(`Localized ${localizeGraphyFiles(files)} graphy file(s) in ${target}`);
}
