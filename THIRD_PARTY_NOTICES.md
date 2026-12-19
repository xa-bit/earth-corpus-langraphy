# Third-party notices

This repository vendors source modules from the following sibling projects. Each project declares the MIT License in its `package.json`; `md-clean-factual` also provides a `LICENSE` file, retained at `src/core/markdown/LICENSE`.

| Package | Version | Source commit / snapshot | Files used here |
|---|---:|---|---|
| md-clean-factual | 2.0.0 | `0f51252` | `src/core/markdown/server/` |
| md-chunks-factual | 1.0.0 | `f37d031` | `src/core/chunking/server/` |
| chunks-q-factual | 1.0.0 | `f54a5a3` | `src/core/questions/server/` |
| q-a-factual | 1.0.0 | `64f7c27` | `src/core/answers/` |
| qa-r | 1.0.0 | local workspace snapshot, 2026-12-19 | `src/core/thinking/` |
| qa-stats | 1.0.0 | `7f5ac46` | `src/core/classification/server/`, `data/taxonomy/` |
| wiki-qa | 1.0.0 | `d983875` | `src/core/overview/server/`, `src/core/overview/vendor/katex/` |

The migrated files are embedded in this repository and no runtime dependency on the original project directories remains.

## MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
