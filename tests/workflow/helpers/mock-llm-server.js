"use strict";

const http = require("http");

function findBalancedJson(text, start) {
  const open = text[start];
  const close = open === "[" ? "]" : "}";
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null;
}

function parseFirstJson(text) {
  const s = String(text || "");
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== "{" && s[i] !== "[") continue;
    const block = findBalancedJson(s, i);
    if (!block) continue;
    try {
      return JSON.parse(block);
    } catch {
      // keep scanning
    }
  }
  return null;
}

function jsonAfter(prompt, marker) {
  const idx = prompt.lastIndexOf(marker);
  if (idx < 0) return null;
  return parseFirstJson(prompt.slice(idx + marker.length));
}

function textAfter(prompt, marker, endMarker) {
  const idx = prompt.lastIndexOf(marker);
  if (idx < 0) return "";
  let tail = prompt.slice(idx + marker.length);
  if (endMarker) {
    const end = tail.indexOf(endMarker);
    if (end >= 0) tail = tail.slice(0, end);
  }
  return tail.trim();
}

function normalizeText(text) {
  return String(text || "").replace(/\s+/g, " ").trim();
}

function respond(prompt, system) {
  const p = String(prompt || "");
  const sys = String(system || "");
  const all = sys + "\n" + p;
  if (p.includes("Reply with exactly: OK")) return "OK";

  // ---- counterexample answer detection ----
  if (p.includes("Counterexample Answer Detection Judge")) {
    return JSON.stringify({
      detected: true,
      identified_error: "The mock answer identifies the intentionally false premise.",
      corrected_answer: "The mock answer corrects the false premise.",
      reason: "mock counterexample detection passes",
    });
  }

  // ---- q-a-factual four-stage answer pipeline ----
  if (p.includes("question-oriented scientific information extraction")) {
    return JSON.stringify({
      question_objective: "Explain the mock scientific relationship.",
      source_information: [
        {
          id: "E1",
          statement: "The supplied source supports the mock scientific claim.",
          source_evidence: "Mock source evidence.",
        },
      ],
      source_internal_conflicts: [],
      cross_sentence_relationships: [],
    });
  }
  if (p.includes("scientific knowledge enhancement and validation")) {
    const counterexample = p.includes("Why does the mock scientific process");
    return JSON.stringify({
      preserved_source_information: ["The supplied source supports the mock scientific claim."],
      integrated_knowledge: [
        {
          knowledge: "The mock source supports the answer through the stated scientific relationship.",
          support: "source-derived",
        },
      ],
      source_science_conflicts: [],
      process_provenance: [],
      mathematical_verification: [],
      answer_constraints: [],
      question_premise_issues: counterexample
        ? [
            {
              premise: "The mock scientific process increases when its controlling variable is removed.",
              issue: "The mock source establishes the opposite direction.",
              scientifically_valid_interpretation: "The mock process decreases when the controlling variable is removed.",
            },
          ]
        : [],
    });
  }
  if (p.includes("conservative technical correction audit")) {
    return "The supplied source supports the mock scientific relationship. This is a mock answer.";
  }
  if (p.includes("Produce a complete, scientifically accurate, self-contained answer")) {
    return "The supplied source supports the mock scientific relationship. This is a mock answer.";
  }
  if (p.includes("strict reviewer of fine-tuning QA data")) {
    return JSON.stringify({ score: 5, reasons: ["mock answer is grounded"], factual_ok: true });
  }

  // ---- QA-R thinking pipeline ----
  if (p.includes("preparing a minimal reasoning plan")) {
    return JSON.stringify({
      question_target: "Explain the mock scientific relationship.",
      key_facts: [
        {
          content: "The mock source states a scientific relationship.",
          status: "source_explicit",
          role: "supports the reference answer",
        },
      ],
      reasoning_steps: [
        {
          step: 1,
          purpose: "Connect the source fact to the answer.",
          basis: "The source explicitly states the relationship.",
          connection: "Explains the mock answer.",
        },
      ],
      must_preserve: [],
      unresolved_or_excluded: [],
    });
  }
  if (p.includes("writing a concise scientific reasoning section")) {
    return "<think>The mock source states the scientific relationship, so the mock answer follows from it.</think>";
  }
  if (p.includes("format validator for scientific thinking outputs")) {
    const original = textAfter(p, "Thinking output to validate:");
    return JSON.stringify({ valid: true, issues: [], corrected_thinking: original });
  }

  // ---- q-factual basic dedup ----
  if (p.includes("conservative duplicate detector for basic")) {
    return JSON.stringify({ groups: [], low_value: [] });
  }

  // ---- logic-first book/chunk framework and question families ----
  if (p.includes("Book-chunk Role Cartographer")) {
    const payload = parseFirstJson(p) || { chunk_title_inventory: [] };
    return JSON.stringify({
      chunk_roles: (payload.chunk_title_inventory || []).map((row) => ({
        chunk_id: row.chunkId,
        order: row.order,
        title: row.title,
        chapter: String((row.chapterPath || [])[0] || "Mock chapter"),
        role_in_chapter: "Develop one necessary reasoning step.",
        role_in_book: "Contribute to the connected mock explanation.",
        main_thread: "From problem motivation through mechanism to criterion.",
      })),
    });
  }
  if (p.includes("Book-level Scientific Framework Architect")) {
    const payload = parseFirstJson(p) || { chunk_title_inventory: [] };
    const inventory = payload.chunk_title_inventory || [];
    const chapters = new Map();
    for (const row of inventory) {
      const chapter = String((row.chapterPath || [])[0] || "Mock chapter");
      if (!chapters.has(chapter)) chapters.set(chapter, []);
      chapters.get(chapter).push(row.chunkId);
    }
    return JSON.stringify({
      book_purpose: "建立 mock 科学问题的完整动力机制理解。",
      reader_capability: "能够推导并检验 mock 推理链。",
      global_logic: [
        "第一步：建立基本框架\n目的是明确研究对象；为了达成该目的，需要讲解基本概念；因此，第一部分讲述基本框架。",
        "第二步：推导核心机制\n目的是解释机制；为了达成该目的，需要讲解控制方程；因此，第二部分讲述机制推导。",
        "第三步：给出判据与应用\n目的是检验理论；为了达成该目的，需要讲解判据与条件；因此，第三部分讲述判据与应用。"
      ],
      chapter_framework: [...chapters].map(([chapter, chunkIds], index) => ({
        chapter,
        role: `为了讲清楚 mock 主题 ${index + 1}，本章将建立相应推理环节。`,
        section_logic: chunkIds.map((id, i) => ({ section: `${chapter} · 小节 ${i + 1} (${id})`, logic: "先给出问题设定，再引出本块核心机制。" })),
        chunk_ids: chunkIds,
      })),
    });
  }
  if (p.includes("Source-grounded Chunk Narrative Cartographer")) {
    const payload = parseFirstJson(p) || {};
    const segments = payload.source_segments || [];
    return JSON.stringify({
      chunk_role_confirmed: "本分块实际通过问题设定、机制推导和判据给出完成了章节交给它的叙事任务。",
      main_theme: "围绕给定主旋律，从物理问题逐步推进到可检验的数学判据。",
      narrative_chain: ["Step 1：提出问题并给出模型设定", "Step 2：推导控制关系并引入关键变量", "Step 3：得出判据并说明适用条件"],
      segment_map: segments.map((seg, index) => ({
        segment_id: seg.segment_id,
        start_paragraph_id: seg.start_paragraph_id,
        role: index === 0 ? "承担开篇定位与问题引入，承接章节主旋律。" : "推进主旋律中的推导与解释环节。",
        summary: `原文本分段围绕主旋律展开了具体论证（mock 概括 ${index + 1}）。`,
        transition: index === segments.length - 1 ? "收束本块结论并交给后续章节。" : "自然引出下一分段的推导内容。",
      })),
      narrative_features: ["推导段落紧随物理假设出现，公式服务于主旋律推进。"],
    });
  }
  if (p.includes("Narrative Four-type Assessment Writer")) {
    const inputIdx = p.indexOf("## Input");
    const payload = parseFirstJson(inputIdx >= 0 ? p.slice(inputIdx) : p) || {};
    const segments = Array.isArray(payload.segments) ? payload.segments : [];
    const segId = (offset) => (segments.length ? segments[offset % segments.length].segment_id : `S${offset + 1}`);
    return JSON.stringify({
      set_summary: "Mock four-type assessment set spanning four stages of the narrative.",
      items: [
        {
          kind: "qa",
          segment_id: segId(0),
          question: "How does the controlling parameter determine the stable regime of the discretized diffusion process?",
          evidence_quotes: [],
          focus_point: "controlling parameter to stability criterion",
        },
        {
          kind: "trueFalse",
          segment_id: segId(1),
          statement: "The stable regime requires the amplification magnitude to stay bounded by unity.",
          expected_answer: true,
          rationale: "Bounded amplification keeps modal growth under control.",
        },
        {
          kind: "singleChoice",
          segment_id: segId(2),
          question: "Which condition characterizes a marginally stable explicit diffusion step?",
          options: [
            { label: "A", text: "The amplification factor reaches $1$ in magnitude for the highest resolved mode." },
            { label: "B", text: "The amplification factor exceeds $2$ for every mode." },
            { label: "C", text: "The diffusion coefficient becomes negative." },
            { label: "D", text: "The time step is independent of grid spacing." },
          ],
          correct_option: "A",
          rationale: "Marginal stability corresponds to unit amplification magnitude.",
        },
        {
          kind: "multiChoice",
          segment_id: segId(3),
          question: "Which statements about modal stability analysis of an explicit diffusion scheme are correct?",
          options: [
            { label: "A", text: "Stability is assessed through the amplification factor of Fourier modes." },
            { label: "B", text: "A scheme stable for one time step is unconditionally stable for all time steps." },
            { label: "C", text: "The largest resolved wavenumber typically imposes the strictest time-step bound." },
            { label: "D", text: "Stability guarantees that truncation error vanishes." },
          ],
          correct_options: ["A", "C"],
          rationale: "A and C follow the modal analysis; B confuses conditional with unconditional stability and D confuses stability with consistency.",
        },
      ],
    });
  }
  if (p.includes("Narrative Four-type Assessment Auditor")) {
    return JSON.stringify({ passed: true, issues: [], segment_alignment: "aligned", choice_validity: "valid" });
  }

  // ---- per-segment logic chains and nine-product assessment items ----
  if (p.includes("Thinking Format / Source-Leakage Check")) {
    return JSON.stringify({ passed: true, issues: [] });
  }
  if (p.includes("Segment Logic-Chain Extractor")) {
    const payload = parseFirstJson(p) || {};
    const seg = payload.segment || {};
    const text = String(seg.text || "Mock segment source text.");
    return JSON.stringify({
      segment_id: seg.segment_id || "S1",
      chain_title: "mock 分段逻辑链",
      problem: "本段解决如何由控制参数判定离散格式稳定区间的问题。",
      reasoning_steps: [
        "先给出离散步与模态试解，明确稳定性要控制每步增长。",
        "将试解代入离散格式，得到放大因子关于控制参数的表达式。",
        "由最危险模态要求放大因子模不超过 1，推出参数限制。",
      ],
      result: "稳定要求最危险模态的放大因子模不超过 $1$，从而得到控制参数上限。",
      conditions: ["均匀网格与常系数", "线性纯扩散问题"],
      importance: "该链条是本段判据推导与后续题目生成的核心。",
      quick_check: "取最高可分辨模态，检查参数上限处放大因子模是否恰为 $1$。",
      evidence_quotes: [text.slice(0, Math.min(80, text.length))],
    });
  }
  if (p.includes("Segment Logic-Chain Auditor")) {
    return JSON.stringify({ passed: true, issues: [] });
  }
  if (p.includes("Segment Normal-Question Writer")) {
    const payload = parseFirstJson(p) || {};
    const text = String((payload.segment || {}).text || "Mock segment source text.");
    return JSON.stringify({
      question: "How does the controlling parameter determine the stable regime of the discretized diffusion process, and why must the most dangerous mode set the bound?",
      focus_point: "amplification factor to stability bound",
      evidence_quotes: [text.slice(0, Math.min(80, text.length))],
    });
  }
  if (p.includes("Segment Normal-Question Auditor")) {
    return JSON.stringify({ passed: true, issues: [] });
  }
  if (p.includes("Segment Counterexample-Question Writer")) {
    const payload = parseFirstJson(p) || {};
    const text = String((payload.segment || {}).text || "Mock segment source text.");
    return JSON.stringify({
      question: "A diffusion scheme uses an amplification factor whose magnitude is allowed to reach $2$ for the highest resolved mode because physical diffusion decays anyway. Analyze the long-time modal behaviour of this scheme.",
      flaw_type: "false_premise",
      false_premise: "Amplification magnitude up to $2$ is acceptable for a pure diffusion scheme.",
      why_false: "Pure diffusion has no physical exponential growth, so stability requires amplification magnitude at most $1$ for every resolved mode.",
      expected_correction: "The amplification magnitude must satisfy $|\\varrho| \\le 1$ for every resolved mode; allowing $2$ produces numerical instability.",
      evidence_quotes: [text.slice(0, Math.min(80, text.length))],
    });
  }
  if (p.includes("Segment Counterexample-Construction Auditor")) {
    return JSON.stringify({ passed: true, issues: [] });
  }
  if (p.includes("Segment True/False Item Writer")) {
    const payload = parseFirstJson(p) || {};
    const text = String((payload.segment || {}).text || "Mock segment source text.");
    return JSON.stringify({
      statement: "For a pure diffusion scheme, stability requires the amplification magnitude of every resolved mode to stay at or below unity.",
      expected_answer: true,
      rationale: "Without physical exponential growth, any mode with $|\\varrho|>1$ grows without bound, so $|\\varrho|\\le 1$ is required.",
      evidence_quotes: [text.slice(0, Math.min(80, text.length))],
    });
  }
  if (p.includes("Segment Single-Choice Item Writer")) {
    const payload = parseFirstJson(p) || {};
    const text = String((payload.segment || {}).text || "Mock segment source text.");
    return JSON.stringify({
      question: "Which condition characterizes a marginally stable explicit diffusion step?",
      options: [
        { label: "A", text: "The amplification factor reaches $1$ in magnitude for the highest resolved mode." },
        { label: "B", text: "The amplification factor exceeds $2$ for every mode." },
        { label: "C", text: "The diffusion coefficient becomes negative." },
        { label: "D", text: "The time step is independent of grid spacing." },
      ],
      correct_option: "A",
      rationale: "Marginal stability corresponds to unit amplification magnitude; B is unstable, C is unphysical and D contradicts the grid-dependent bound.",
      evidence_quotes: [text.slice(0, Math.min(80, text.length))],
    });
  }
  if (p.includes("Segment Multiple-Choice (multi-select) Item Writer")) {
    const payload = parseFirstJson(p) || {};
    const text = String((payload.segment || {}).text || "Mock segment source text.");
    return JSON.stringify({
      question: "Which statements about modal stability analysis of an explicit diffusion scheme are correct?",
      options: [
        { label: "A", text: "Stability is assessed through the amplification factor of Fourier modes." },
        { label: "B", text: "A scheme stable for one time step is unconditionally stable for all time steps." },
        { label: "C", text: "The largest resolved wavenumber typically imposes the strictest time-step bound." },
        { label: "D", text: "Stability guarantees that truncation error vanishes." },
      ],
      correct_options: ["A", "C"],
      rationale: "A and C follow the modal analysis; B confuses conditional with unconditional stability and D confuses stability with consistency.",
      evidence_quotes: [text.slice(0, Math.min(80, text.length))],
    });
  }
  if (p.includes("Segment Objective-Item Auditor")) {
    return JSON.stringify({ passed: true, issues: [] });
  }
  if (p.includes("Counterexample Corrective Answer Writer")) {
    return "Allowing amplification magnitude $2$ would make the highest resolved mode grow by a factor of $2$ each step, so repeated application diverges. The hidden premise is therefore false: a pure diffusion problem has no physical exponential growth, and stability requires $|\\varrho|\\le 1$ for every resolved mode. With that corrected premise, the scheme must keep its controlling parameter below the bound where the most dangerous mode reaches unit amplification. This is a corrected mock answer.";
  }
  if (p.includes("Model Evaluation Judge")) {
    const payload = parseFirstJson(p) || {};
    const answer = String(payload.model_answer || "");
    const wrong = /MOCK_WRONG|definitely incorrect answer/i.test(answer);
    const partial = /MOCK_PARTIAL/i.test(answer);
    return JSON.stringify({
      score: wrong ? 0 : partial ? 0.5 : 1,
      verdict: wrong ? "wrong" : partial ? "partial" : "correct",
      reason: wrong ? "mock judge: answer misses the reference" : "mock judge: answer matches the reference",
      detected_premise: payload.kind === "counterexample" ? !wrong : null,
    });
  }

  // ---- knowledge extraction / knowledge value ----
  if (p.includes("Scientific Content Analysis and Knowledge Mapping Expert")) {
    let windowText = textAfter(p, "## Text to Analyze:");
    const fb = windowText.indexOf("## Previous attempt feedback");
    if (fb >= 0) windowText = windowText.slice(0, fb).trim();
    const norm = normalizeText(windowText) || "Mock scientific text.";
    const quote = norm.slice(0, Math.min(160, norm.length));
    return JSON.stringify({
      chunk_overview: { main_purpose: "Mock purpose", scope: "Mock scope", main_topics: ["mock topic"] },
      knowledge_inventory: [
        {
          id: "K1",
          proposition: `Mock scientific knowledge derived from the supplied source: ${norm.slice(0, 60)}`,
          knowledge_type: "fact",
          scientific_significance: "medium",
          generalizability: "general",
          quantitative_status: "qualitative",
          independent_value: true,
          source_evidence: [quote],
          key_entities: ["ocean circulation"],
          key_variables: ["temperature"],
          key_processes: ["mixing"],
        },
      ],
      knowledge_relations: [],
      math_targets: [],
    });
  }
  if (p.includes("Scientific Questionability Assessment Expert")) {
    const inventory = jsonAfter(p, "## Knowledge Inventory (upstream knowledge points found in this context)");
    const list = Array.isArray(inventory) ? inventory : [];
    return JSON.stringify({
      assessments: list.map((item) => ({
        node_id: item.node_id,
        disposition: "eligible",
        reason: "mock knowledge point is questionable",
      })),
    });
  }

  // ---- question generation (Basic / Single / Cross) ----
  if (p.includes("Scientific Counterexample Question Writer")) {
    const plans = jsonAfter(p, "## Approved Counterexample Question Plans");
    return JSON.stringify(
      (Array.isArray(plans) ? plans : []).map((plan) => ({
        plan_id: plan.plan_id,
        question: "Why does the mock scientific process increase when its controlling variable is removed?",
        evidence_quotes: [],
        counterexample: {
          flaw_type: "false_premise",
          false_premise: "The mock scientific process increases when its controlling variable is removed.",
          why_false: "The mock source establishes the opposite relationship.",
          expected_correction: "The mock process decreases when the controlling variable is removed.",
        },
      }))
    );
  }
  if (p.includes("Basic Scientific Question Writer")) {
    const plans = jsonAfter(p, "## Approved Basic Question Plans");
    return JSON.stringify(
      (Array.isArray(plans) ? plans : []).map((plan) => {
        const concept = String(plan.concept || "").trim();
        return {
          plan_id: plan.plan_id,
          question: concept ? `What is ${concept}?` : "What is the basic concept?",
          // A grounded Basic question needs at least one verbatim quote that
          // contains the plan concept; the concept phrase itself is a valid
          // contiguous substring of the Source Context for grounded plans.
          evidence_quotes: concept ? [concept] : [],
        };
      })
    );
  }
  if (p.includes("Scientific Individual Question Generation Expert")) {
    const plans = jsonAfter(p, "## Approved Individual Question Plans");
    return JSON.stringify(
      (Array.isArray(plans) ? plans : []).map((plan) => ({
        plan_id: plan.plan_id,
        question: `How does the detailed scientific mechanism for mock plan ${plan.plan_id} operate?`,
        evidence_quotes: [],
      }))
    );
  }
  if (p.includes("Cross-document Question Generation Expert")) {
    const plans = jsonAfter(p, "## Approved Cross-document Group Plans");
    return JSON.stringify(
      (Array.isArray(plans) ? plans : []).map((plan) => ({
        plan_id: plan.plan_id,
        question: `Which cross-chunk scientific relation is tested by mock group ${plan.group_id}?`,
      }))
    );
  }

  // ---- value / format prompts ----
  if (p.includes("Counterexample Question Quality Auditor")) {
    const questions = jsonAfter(p, "Questions (JSON):");
    return JSON.stringify(
      (Array.isArray(questions) ? questions : []).map((q) => ({
        index: q.index,
        keep: true,
        reason: "mock counterexample construction passes",
      }))
    );
  }
  if (p.includes("strict scientific QA quality reviewer")) {
    const questions = jsonAfter(p, "Questions (JSON):");
    return JSON.stringify(
      (Array.isArray(questions) ? questions : []).map((q) => ({
        index: q.index,
        keep: true,
        reason: "mock quality check passes",
      }))
    );
  }
  if (p.includes("strict question-independence auditor")) {
    const questions = jsonAfter(p, "Questions (JSON):");
    return JSON.stringify(
      (Array.isArray(questions) ? questions : []).map((q) => ({
        index: q.index,
        keep: true,
        reason: "mock independence check passes",
      }))
    );
  }
  if (p.includes("Knowledge Point Format and Source Check")) return JSON.stringify({ passed: true, issues: [], retryable: true });
  if (p.includes("Question Leakage and Copying Checker")) return JSON.stringify({ passed: true, issues: [] });
  if (p.includes("Answer Format and Source-Leakage Reviewer")) return JSON.stringify({ passed: true, issues: [], retryable: true });
  if (p.includes("Cross-chunk Knowledge Value Judge")) return JSON.stringify({ passed: true, reason: "mock cross knowledge has value", issues: [] });
  if (p.includes("Cross-chunk Knowledge Format and Traceability Checker")) return JSON.stringify({ passed: true, issues: [], retryable: true });

  // ---- pair / cross prompts ----
  if (p.includes("Title-level Chunk Pair Screener")) {
    const payload = jsonAfter(p, "Input:");
    return JSON.stringify({ pair_id: payload && payload.pair_id, potentially_related: true, reason: "mock title-level potential relation" });
  }
  if (p.includes("Cross-chunk Relation Variable Analyst")) {
    const payload = jsonAfter(p, "Input:");
    const a = payload && payload.chunk_a && payload.chunk_a.knowledge_points && payload.chunk_a.knowledge_points[0];
    const b = payload && payload.chunk_b && payload.chunk_b.knowledge_points && payload.chunk_b.knowledge_points[0];
    return JSON.stringify({
      pair_id: payload && payload.pair_id,
      has_relation: true,
      variables: [{ name: "mock shared variable", meaning_in_a: "mock A", meaning_in_b: "mock B", relationship: "mock relation" }],
      relations: [
        {
          knowledge_id_a: a ? a.knowledge_id : "",
          knowledge_id_b: b ? b.knowledge_id : "",
          relation_type: "mechanistic",
          direction: "BIDIRECTIONAL",
          description: "mock cross-chunk relation",
        },
      ],
      reason: "mock pair has a meaningful relation",
    });
  }
  if (p.includes("Cross-chunk Integrated Knowledge Synthesizer")) {
    const payload = jsonAfter(p, "Input:");
    const a = payload && payload.chunk_a;
    const b = payload && payload.chunk_b;
    return JSON.stringify({
      pair_id: payload && payload.pair_id,
      syntheses: [
        {
          proposition: `The mock cross-chunk relation connects ${a && a.chunk_id} and ${b && b.chunk_id} through a shared scientific mechanism.`,
          knowledge_ids_a: a && a.knowledge_points ? a.knowledge_points.map((k) => k.knowledge_id) : [],
          knowledge_ids_b: b && b.knowledge_points ? b.knowledge_points.map((k) => k.knowledge_id) : [],
          relation_variables: ["mock shared variable"],
          integration_mechanism: "The two sides jointly establish the mock integrated mechanism.",
          source_paragraph_ids_a: [],
          source_paragraph_ids_b: [],
          confidence: "medium",
        },
      ],
    });
  }
  if (p.includes("Two-chunk Necessity Judge")) {
    return JSON.stringify({ necessary: true, reason: "mock question needs both chunks" });
  }

  // ---- answer repair ----
  if (p.includes("Answer Repair")) {
    return "The supplied source supports the mock scientific relationship. This is a repaired mock answer.";
  }

  // ---- classification ----
  if (p.includes("Scientific Question Discipline Classifier")) {
    const taxonomy = jsonAfter(p, "Taxonomy:");
    const contentTypes = jsonAfter(p, "Content types:");
    const tree = taxonomy && Array.isArray(taxonomy.tree) ? taxonomy.tree : [];
    const chosen = tree.find((n) => Array.isArray(n.children) && n.children.length) || tree[0];
    const l2 = chosen && chosen.children && chosen.children[0] ? chosen.children[0].label : null;
    const ct = contentTypes && Array.isArray(contentTypes.types) && contentTypes.types[0] ? contentTypes.types[0].label : null;
    return JSON.stringify({
      subjects: chosen ? [{ l1: chosen.label, l2s: l2 ? [l2] : [] }] : [],
      contentType: ct,
      reason: "mock classification",
      confidence: 0.9,
    });
  }

  throw new Error(`mock server: unrecognized prompt (first 160 chars): ${p.slice(0, 160)}`);
}

function startMockLlmServer(options = {}) {
  const server = http.createServer((req, res) => {
    if (req.method !== "POST" || !/\/chat\/completions$/.test(req.url || "")) {
      res.writeHead(404, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "not found" }));
      return;
    }
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", async () => {
      try {
        const parsed = JSON.parse(body || "{}");
        const messages = Array.isArray(parsed.messages) ? parsed.messages : [];
        const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n");
        const prompt = messages.filter((m) => m.role !== "system").map((m) => m.content).join("\n");
        if (options.delayMs) await new Promise((resolve) => setTimeout(resolve, Number(options.delayMs)));
        const content = options.customRespond
          ? await options.customRespond(prompt, system, respond)
          : respond(prompt, system);
        res.writeHead(200, { "content-type": "application/json" });
        res.end(
          JSON.stringify({
            id: `mock-${Date.now()}`,
            object: "chat.completion",
            choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
            usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 },
          })
        );
      } catch (error) {
        res.writeHead(500, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: { message: error.message } }));
      }
    });
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve({
        server,
        port: address.port,
        url: `http://127.0.0.1:${address.port}/v1`,
        close: () =>
          new Promise((resolveClose) => {
            server.close(() => resolveClose());
          }),
      });
    });
  });
}

module.exports = { startMockLlmServer, respond, parseFirstJson };
