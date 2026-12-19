# KaTeX (vendored)

- Version: 0.16.11
- Source: https://github.com/KaTeX/KaTeX
- License: MIT (see `LICENSE`)
- Usage: `server/math.js` requires `katex.min.js` at overview-generation time and
  renders `$...$` / `$$...$$` to native MathML. The generated overview does not
  need KaTeX CSS/fonts or client-side JavaScript for preview.
