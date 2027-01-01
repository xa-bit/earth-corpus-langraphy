"use strict";

// Public-question contract helpers shared by generation, evaluation, and the
// standalone precision scanner. Kept dependency-free so it can be required by
// scripts and unit tests.

const INTRODUCTION_SECTION_KEY_RE = /^1\./;

// "Introduction" is the book's Chapter 1 (the chapter title is literally
// "Introduction"; its chunks are titled "Introduction — Section 1.x").  Prefer
// the chapter/path metadata when available, and fall back to the section key
// only for legacy rows that no longer carry chunk metadata.
function isIntroductionChunk(chunk) {
  if (!chunk) return false;
  const path = Array.isArray(chunk.chapterPath) ? chunk.chapterPath : [];
  if (path.some((x) => /^\s*introduction\s*$/i.test(String(x || "")))) return true;
  if (/^\s*introduction\s*(?:—|–|-|:)/i.test(String(chunk.title || ""))) return true;
  if (/^\s*1\.\s*introduction\b/i.test(String(chunk.title || ""))) return true;
  return false;
}

function isIntroductionSectionKey(sectionKey) {
  return INTRODUCTION_SECTION_KEY_RE.test(String(sectionKey || "").trim());
}

// Phrases that make a public item depend on an unprovided discourse/source
// ("the discussion", "the passage", "the text", "according to the source"...).
// Deliberately does NOT flag the accepted textbook-attribution form used to
// hedge a source heuristic ("the textbook's argument/claim is ..."), nor
// mathematical uses such as "source term".
const SOURCE_SCAFFOLD_RES = [
  /\bsupported by the discussion\b/i,
  /\b(?:according to|as (?:discussed|stated|shown|described|presented|mentioned|argued|claimed|noted) (?:in|by)?|in|from|by)\s+(?:the\s+|this\s+|that\s+)?(?:\w+\s+){0,2}discussion\b/i,
  /\b(?:the|this|that|preceding|foregoing|above|introductory|present)\s+(?:\w+\s+){0,2}discussion(?:'s|’s)?\b/i,
  /\b(?:as discussed|as described above|as stated in the text|as presented in the introductory discussion)\b/i,
  /\b(?:the|this|that)\s+(?:passage|excerpt|narrative|account|presentation|author)\b/i,
  /\b(?:the|this|that)\s+text\b/i,
  /\b(?:the|this|that)\s+section\b/i,
  /\b(?:the|this)\s+source\s+(?:states|says|explains|shows|describes|mentions|argues|claims|provides)\b/i,
  /\b(?:according to|in|from|by)\s+(?:the\s+)?(?:passage|text|source|section|excerpt)\b/i,
];

function detectSourceScaffolding(text) {
  const value = String(text == null ? "" : text);
  if (!value) return null;
  for (const re of SOURCE_SCAFFOLD_RES) {
    const hit = value.match(re);
    if (hit) return hit[0];
  }
  return null;
}

module.exports = {
  isIntroductionChunk,
  isIntroductionSectionKey,
  detectSourceScaffolding,
};
