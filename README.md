# Agent Build

Named pointers draw the visible page and reverse at either edge as you scroll. Plain HTML, no dependencies. Open [demo.html](demo.html) and scroll both ways.

Copy agent-build.css, agent-build.js and both license files from [v1.0.0](https://github.com/I-am-Mr-Rookie/agent-build/tree/v1.0.0). Load the stylesheet and deferred script before first paint:

```html
<link rel="stylesheet" href="agent-build.css">
<script defer src="agent-build.js"></script>
<body data-build-mode="home">
  <h1 data-build="Set title|শিরোনাম লিখি" data-build-color="#185842" data-build-lead>Field notes</h1>
</body>
```

- Mark individual leaves, not a wrapper and its children. Home mode uses CSS masks; avoid elements with existing masks. Lead jobs go first. Use short names and dark colors. The optional second name follows the document's Bangla language setting.
- Use `data-build-mode="work"` for forms. Content stays complete. One pointer at a time looks for nearby whitespace outside DOM text, controls and whole `data-build-protect` rectangles. Mark result regions, canvas, embedded UI and generated content explicitly. Leave 36px gaps; unsafe positions are skipped.
- Designed for document scrolling and ordinary light DOM. New content is observed. Focus and reduced motion show finished content. Missing either asset leaves the page usable.

MIT. Pointer geometry from [CursorSwarm](https://github.com/ZhengLinLei/cursor-swarm.js), © 2026 ZhengLinLei, MIT. Keep [its notice](CursorSwarm-LICENSE.txt) and [ours](LICENSE).
