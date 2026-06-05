# Changelog

All notable changes to coderecap are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres
to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] — 2026-06-05

### Added

- First public release.
- `git log` parser with author-local time, binary-file and rename handling.
- Analysis pipeline: time-of-day rhythm, longest/current streaks, most-touched
  files and directories, commit-message vocabulary, and ten deterministic personas.
- Renderers: a colored terminal card, a shareable SVG card (four themes), plus
  JSON and Markdown exports.
- CLI (`coderecap`) with `scan` (default), `report`, and `init` commands;
  `--year` / `--since` / `--until` / `--all`, `--author` / `--all-authors`,
  `--theme`, `--config`, `--stdin`, and `--no-color`.
- Pure, dependency-free, browser-safe core exported for library use.

[0.1.0]: https://github.com/didrod205/coderecap/releases/tag/v0.1.0
