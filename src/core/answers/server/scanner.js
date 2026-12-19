"use strict";

// 目录扫描：定位 chunks-q-factual 产物（<stem>-q/ 目录，含 -q.jsonl / -q-refs.json / -q-meta.json）。
// 上游布局：md-chunks-factual 产物 <stem>-chunks.jsonl（+ -chunks.md）所在文件夹内，
// chunks-q-factual 写 <stem>-q/ 子目录；q-a-factual 产物写入同级 <stem>-qa/。
// 扫描逻辑与 research 版一致：递归寻找含 -q.jsonl 的 -q 目录，不依赖上游文件存在。

const fs = require("fs");
const path = require("path");

const Q_DIR_SUFFIX = "-q";
const Q_SUFFIX = "-q.jsonl";
const QREFS_SUFFIX = "-q-refs.json";
const QMETA_SUFFIX = "-q-meta.json";
const QA_DIR_SUFFIX = "-qa";
const QA_SUFFIX = "-qa.jsonl";
const QA_META_SUFFIX = "-qa-meta.json";
const QA_COMPARE_SUFFIX = "-qa-compare.jsonl";
const QA_CORRECTION_SUFFIX = "-qa-self-check-correction.md";

function listDir(dir) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
}

/** 递归寻找所有含 -q.jsonl 的目录（跳过隐藏目录与 MinerU output；以 -q.jsonl 为锚，不依赖 pdf） */
function walkQDirs(root) {
  const out = [];
  const stack = [root];
  while (stack.length) {
    const dir = stack.pop();
    let names;
    try {
      names = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const ent of names) {
      if (!ent.isDirectory()) continue;
      if (ent.name.startsWith(".") || ent.name.toLowerCase() === "mineru output") continue;
      const sub = path.join(dir, ent.name);
      if (ent.name.endsWith(Q_DIR_SUFFIX)) {
        // 候选 -q 目录：内含 *.jsonl 即视为问题产物
        const hasQ = listDir(sub).some((e) => e.isFile() && e.name.endsWith(Q_SUFFIX));
        if (hasQ) {
          out.push(sub);
          continue;
        }
      }
      stack.push(sub);
    }
  }
  return out;
}

/**
 * 扫盘：每个 -q 目录生成一条待处理条目。
 * status: done（-qa.jsonl 已存在）| ready（-q.jsonl 存在）| broken（目录存在但缺 -q.jsonl）
 */
function scanRoot(root) {
  const entries = [];
  for (const qDir of walkQDirs(root)) {
    const stem = path.basename(qDir).slice(0, -Q_DIR_SUFFIX.length);
    const qPath = path.join(qDir, stem + Q_SUFFIX);
    if (!fs.existsSync(qPath)) continue;
    const refsPath = path.join(qDir, stem + QREFS_SUFFIX);
    const metaPath = path.join(qDir, stem + QMETA_SUFFIX);
    const outDir = path.join(path.dirname(qDir), stem + QA_DIR_SUFFIX);
    const qaPath = path.join(outDir, stem + QA_SUFFIX);
    entries.push({
      qDir,
      dir: path.dirname(qDir),
      relDir: path.relative(root, path.dirname(qDir)) || ".",
      stem,
      qPath,
      refsPath: fs.existsSync(refsPath) ? refsPath : "",
      metaPath: fs.existsSync(metaPath) ? metaPath : "",
      outDir,
      qaPath,
      status: fs.existsSync(qaPath) ? "done" : "ready",
    });
  }
  entries.sort((a, b) => a.relDir.localeCompare(b.relDir) || a.stem.localeCompare(b.stem));
  entries.forEach((e, i) => (e.index = i + 1));
  return entries;
}

/** 文件模式：直接给出若干 -q.jsonl 路径，输出统一到指定目录 */
function scanFiles(files, outputDir) {
  const entries = [];
  for (const qPath of files) {
    const base = path.basename(qPath);
    const stem = base.endsWith(Q_SUFFIX) ? base.slice(0, -Q_SUFFIX.length) : base.replace(/\.jsonl$/i, "");
    const qDir = path.dirname(qPath);
    const refsPath = path.join(qDir, stem + QREFS_SUFFIX);
    const metaPath = path.join(qDir, stem + QMETA_SUFFIX);
    const outDir = path.join(outputDir, stem + QA_DIR_SUFFIX);
    entries.push({
      qDir,
      dir: qDir,
      relDir: qDir,
      stem,
      qPath,
      refsPath: fs.existsSync(refsPath) ? refsPath : "",
      metaPath: fs.existsSync(metaPath) ? metaPath : "",
      outDir,
      qaPath: path.join(outDir, stem + QA_SUFFIX),
      status: fs.existsSync(path.join(outDir, stem + QA_SUFFIX)) ? "done" : fs.existsSync(qPath) ? "ready" : "broken",
    });
  }
  entries.forEach((e, i) => (e.index = i + 1));
  return entries;
}

/** 读取任意 jsonl 为对象数组（容错空行/坏行） */
function readJsonl(file) {
  const rows = [];
  const text = fs.readFileSync(file, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (!t) continue;
    try {
      rows.push(JSON.parse(t));
    } catch {
      /* 跳过坏行 */
    }
  }
  return rows;
}

/** 读取 -q.jsonl 为行数组（容错空行/坏行；误喂 -q-all.jsonl 时剔除 excluded 行） */
function readQJsonl(qPath) {
  return readJsonl(qPath).filter((row) => row && row.question && row.excluded !== true);
}

/** 读取 -qa.jsonl 产物为行数组（浏览用；文件缺失返回 []） */
function readQaJsonl(qaPath) {
  if (!qaPath || !fs.existsSync(qaPath)) return [];
  return readJsonl(qaPath).filter((row) => row && row.question);
}

/**
 * 由 -qa.jsonl 反查对应的 -q.jsonl。
 *
 * 优先使用 -qa-meta.json 记录的 qPath（运行时的真实输入）；若 meta 缺失或过期，
 * 再按家族布局猜。多个候选同时存在时，选择与答案 id 重合最多的那个——同一 stem
 * 可能存在旧的/过滤后的 -q 文件（例如 <stem>-q/ 内的子集），仅靠目录约定会选错，
 * 导致浏览页显示的问题数少于答案数、部分答案看似“未答”。
 *
 * @param {string} qaPath
 * @param {string} stem
 * @param {string[]|null} answerIds  答案行的 id（省略时只按 meta/布局顺序）
 * @returns {{qPath: string, candidates: string[], source: "meta"|"guess"|"overlap"|""}}
 */
function findQPathForAnswers(qaPath, stem, answerIds = null) {
  const qaDir = path.dirname(qaPath);
  const metaFile = path.join(qaDir, stem + QA_META_SUFFIX);
  let metaQPath = "";
  try {
    const meta = JSON.parse(fs.readFileSync(metaFile, "utf8"));
    const raw = meta && typeof meta.qPath === "string" ? meta.qPath : "";
    if (raw) {
      const asIs = raw;
      const fromQaDir = path.isAbsolute(raw) ? raw : path.resolve(qaDir, raw);
      if (fs.existsSync(asIs)) metaQPath = asIs;
      else if (fs.existsSync(fromQaDir)) metaQPath = fromQaDir;
    }
  } catch {
    /* 无 meta 或损坏：按布局猜 */
  }

  const guesses = [
    path.join(path.dirname(qaDir), stem + "-q", stem + "-q.jsonl"),
    path.join(qaDir, stem + "-q", stem + "-q.jsonl"),
    path.join(qaDir, stem + "-q.jsonl"),
    path.join(path.dirname(qaDir), stem + "-q.jsonl"),
  ];
  const candidates = [...new Set([metaQPath, ...guesses].filter(Boolean))];
  const existing = candidates.filter((p) => fs.existsSync(p));
  if (!existing.length) return { qPath: "", candidates, source: "" };

  const ids = answerIds && answerIds.length ? new Set(answerIds.map(String)) : null;
  if (existing.length > 1 && ids) {
    let best = existing[0];
    let bestScore = -1;
    for (const p of existing) {
      let score = 0;
      try {
        score = readQJsonl(p).filter((q) => ids.has(String(q.id))).length;
      } catch {
        score = 0;
      }
      if (score > bestScore) {
        best = p;
        bestScore = score;
      }
    }
    return { qPath: best, candidates, source: best === metaQPath ? "meta" : "overlap" };
  }

  return { qPath: existing[0], candidates, source: existing[0] === metaQPath ? "meta" : "guess" };
}

/** 递归找指定后缀的文件（深度受限，跳过隐藏目录/node_modules） */
function findFilesBySuffix(root, re, maxDepth = 4) {
  const out = [];
  const dir = String(root || "").trim();
  if (!dir || !fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return out;
  const stack = [{ dir, depth: 0 }];
  while (stack.length) {
    const cur = stack.pop();
    let names;
    try {
      names = fs.readdirSync(cur.dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const ent of names) {
      if (ent.name.startsWith(".") || ent.name === "node_modules" || ent.name.toLowerCase() === "mineru output") continue;
      const p = path.join(cur.dir, ent.name);
      if (ent.isDirectory()) {
        if (cur.depth < maxDepth) stack.push({ dir: p, depth: cur.depth + 1 });
      } else if (re.test(ent.name)) {
        out.push(p);
      }
    }
  }
  return out;
}

/**
 * 列出“可浏览/可自查”的输入文件（Web 浏览区下拉用）。
 *
 * 来源：文件夹模式 root 的扫盘结果（优先 <stem>-qa/<stem>-qa.jsonl，其次 -q.jsonl）、
 * 文件模式 filesInput 推导出的答案路径、输出目录 outputDir 下已存在的 *-qa.jsonl。
 * 返回按 QA 优先、修改时间从新到旧排序；每项 {path, stem, kind, qPath, qaPath, mtimeMs, answers}。
 *
 * @param {{root?: string, outputDir?: string, filesInput?: string}} settings
 * @param {string} [baseDir] 相对路径解析基准（默认 cwd）
 */
function listInputFiles({ root = "", outputDir = "", filesInput = "" } = {}, baseDir = process.cwd()) {
  const out = new Map();
  const abs = (p) => (path.isAbsolute(String(p || "")) ? String(p) : path.join(baseDir, String(p || "")));
  const add = (qaPath, qPath, stem) => {
    const qa = qaPath && fs.existsSync(qaPath) ? qaPath : "";
    const q = qPath && fs.existsSync(qPath) ? qPath : "";
    const chosen = qa || q;
    if (!chosen) return;
    const key = path.resolve(chosen);
    if (out.has(key)) return;
    let answers = null;
    if (qa) {
      try {
        const meta = JSON.parse(fs.readFileSync(path.join(path.dirname(qa), stem + QA_META_SUFFIX), "utf8"));
        if (meta && meta.counts && Number.isFinite(Number(meta.counts.answers))) answers = Number(meta.counts.answers);
      } catch {
        /* 无 meta 时不显示条数 */
      }
    }
    let mtimeMs = 0;
    try {
      mtimeMs = fs.statSync(chosen).mtimeMs;
    } catch {
      /* 忽略 */
    }
    out.set(key, { path: chosen, stem, kind: qa ? "qa" : "q", qPath: q, qaPath: qa, mtimeMs, answers });
  };

  const rootDir = String(root || "").trim();
  if (rootDir) {
    const r = abs(rootDir);
    try {
      for (const e of scanRoot(r)) add(e.qaPath, e.qPath, e.stem);
    } catch {
      /* 扫盘失败忽略 */
    }
  }

  const files = String(filesInput || "")
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(abs);
  if (files.length) {
    const outDir = String(outputDir || "").trim() ? abs(String(outputDir).trim()) : path.dirname(files[0]);
    try {
      for (const e of scanFiles(files, outDir)) add(e.qaPath, e.qPath, e.stem);
    } catch {
      /* 忽略 */
    }
  }

  const outDir = String(outputDir || "").trim();
  if (outDir) {
    for (const p of findFilesBySuffix(abs(outDir), /-qa\.jsonl$/i, 4)) {
      add(p, "", path.basename(p).slice(0, -QA_SUFFIX.length));
    }
  }

  // 同一 stem 已有 QA 结果时不再列出裸 -q.jsonl，避免下拉里 72/188 这类
  // 同名不同来源的文件混淆；需要单独浏览问题可直接手工填 -q 路径。
  const qaStems = new Set([...out.values()].filter((f) => f.kind === "qa").map((f) => f.stem));
  return [...out.values()]
    .filter((f) => f.kind === "qa" || !qaStems.has(f.stem))
    .sort((a, b) => (a.kind === "qa" ? 0 : 1) - (b.kind === "qa" ? 0 : 1) || b.mtimeMs - a.mtimeMs || a.stem.localeCompare(b.stem))
    .slice(0, 200);
}

/** 输出目录中某文献的全部产物路径 */
function outputPaths(outDir, stem) {
  return {
    qa: path.join(outDir, stem + QA_SUFFIX),
    meta: path.join(outDir, stem + QA_META_SUFFIX),
    compare: path.join(outDir, stem + QA_COMPARE_SUFFIX),
    correction: path.join(outDir, stem + QA_CORRECTION_SUFFIX),
  };
}

module.exports = {
  Q_DIR_SUFFIX,
  Q_SUFFIX,
  QREFS_SUFFIX,
  QMETA_SUFFIX,
  QA_DIR_SUFFIX,
  QA_SUFFIX,
  QA_META_SUFFIX,
  QA_COMPARE_SUFFIX,
  QA_CORRECTION_SUFFIX,
  walkQDirs,
  scanRoot,
  scanFiles,
  readJsonl,
  readQJsonl,
  readQaJsonl,
  findQPathForAnswers,
  findFilesBySuffix,
  listInputFiles,
  outputPaths,
};
