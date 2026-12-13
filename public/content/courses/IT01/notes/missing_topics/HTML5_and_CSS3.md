# HTML5 and CSS3

HTML (HyperText Markup Language) supplies a document’s structure and meaning; CSS (Cascading Style Sheets) supplies presentation and layout. “HTML5” is now best understood as the modern HTML platform rather than a fixed version: HTML is maintained as a Living Standard, and W3C treats the WHATWG standard as the single current HTML specification. Likewise, there is no single “CSS4” release—CSS is developed as independently levelled modules, so “CSS3” is a historical label for post-CSS2.1 capabilities ([MDN HTML5 glossary](https://developer.mozilla.org/en-US/docs/Glossary/HTML5); [MDN CSS overview](https://developer.mozilla.org/en-US/docs/Web/CSS)).

The mechanics are a pipeline: the browser parses HTML into the DOM, parses CSS into the CSSOM, resolves the cascade (origin/importance, cascade layers, specificity, then source order), computes inherited and specified values, and applies box layout. Semantic elements (`header`, `nav`, `main`, `article`, `section`, `footer`) expose document structure to browsers and assistive technology. Native form controls provide labels, validation and input types before JavaScript is added. CSS modules add flex layout, grid layout, media queries, custom properties and transforms. The full element and property vocabularies are living references, not a frozen HTML5/CSS3 feature list ([MDN HTML element reference](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements); [MDN CSS reference](https://developer.mozilla.org/en-US/docs/Web/CSS)).

**Minimal worked example.**

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Course registration</title>
  <style>
    :root { --accent: #0645ad; }
    body { font-family: system-ui, sans-serif; margin: 0; line-height: 1.5; }
    main { width: min(90%, 70rem); margin-inline: auto; }
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr)); gap: 1rem; }
    .card { border: 1px solid #bbb; border-radius: .5rem; padding: 1rem; }
    a { color: var(--accent); }
  </style>
</head>
<body>
  <main>
    <h1>Courses</h1>
    <section class="cards" aria-label="Available courses">
      <article class="card"><h2>CS506</h2><p>Web Technologies</p></article>
      <article class="card"><h2>CS611</h2><p>Software Quality Engineering</p></article>
    </section>
  </main>
</body>
</html>
```

This uses one HTML document, semantic landmarks, intrinsic responsive grid sizing (`auto-fit`/`minmax`), relative units and custom properties—without presentational markup such as layout tables, `<font>` or spacer GIFs.

Common pitfalls:
- Treating `<div>` plus CSS as a substitute for all semantics. Use native controls and landmarks first; add ARIA only when native HTML cannot express the interaction.
- Assuming HTML5/CSS3 is a version to “install” or that vendor prefixes are universally required. Test the actual feature against the target browser baseline.
- Using fixed pixel widths, absolute positioning for whole pages, or inline styles, which make reflow and maintenance brittle.
- Invalid nesting and missing `alt`, `label` or language metadata. Validate the document and test keyboard operation and zoom at 200%.
- Believing CSS Grid replaces Flexbox: Grid suits two-dimensional tracks; Flexbox suits one-dimensional content distribution. They compose.

## Sources
- [MDN — HTML5 glossary and living-standard status](https://developer.mozilla.org/en-US/docs/Glossary/HTML5)
- [MDN — CSS overview and modular versioning](https://developer.mozilla.org/en-US/docs/Web/CSS)
- [MDN — HTML element reference](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements)