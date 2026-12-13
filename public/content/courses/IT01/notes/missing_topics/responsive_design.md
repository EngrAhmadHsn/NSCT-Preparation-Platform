# Responsive Web Design

Responsive web design (RWD) is a design and implementation strategy in which the same content and URLs adapt layout, images and interaction affordances to the viewport and device capabilities. It solves the fixed-canvas problem: a page authored only for a desktop width forces phone users to zoom and pan horizontally, while separate device-specific sites multiply maintenance. The goal is not merely shrinking a desktop page; it is preserving readable content and operable controls across unknown screen sizes and input modes ([web.dev responsive design basics](https://web.dev/articles/responsive-web-design-basics)).

The mechanics begin with `<meta name="viewport" content="width=device-width, initial-scale=1">`. Without it, mobile browsers commonly lay out at a legacy viewport around 980 CSS pixels and scale the result down. Next, size content to the viewport: use `max-width: 100%` on media, retain intrinsic `width`/`height` attributes to reserve image space, and avoid fixed-width containers that overflow. Use Flexbox for one-dimensional distribution and CSS Grid for track-based layouts. Finally, apply media queries to alter only what the content needs. Start with a narrow layout, expand it until line lengths or spacing become poor, and add a breakpoint there rather than targeting named phone/tablet models ([web.dev: viewport, layout and breakpoints](https://web.dev/articles/responsive-web-design-basics)).

**Minimal mobile-first example.**

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font: 1rem/1.5 system-ui, sans-serif; }
  .layout { display: grid; gap: 1rem; padding: 1rem; }
  .layout > * { min-width: 0; }
  img { max-width: 100%; height: auto; }
  @media (min-width: 48rem) {
    .layout { grid-template-columns: 16rem minmax(0, 1fr); }
  }
</style>
<div class="layout">
  <nav aria-label="Course sections"><a href="#notes">Notes</a></nav>
  <main><h1>CS506 notes</h1><p>Readable at every width.</p></main>
</div>
```

The base rule is a one-column phone layout; only at `48rem` does the sidebar appear. `min-width: 0` allows grid children to shrink instead of overflowing. Test by resizing continuously, not just at three device widths, and also check touch targets, keyboard focus, orientation, text zoom and content added dynamically.

Common pitfalls:
- Omitting the viewport meta tag, then adding CSS breakpoints that never match the expected device width.
- Desktop-first fixed widths, absolute positions or large images causing horizontal scrolling. Constrain media and use `minmax(0, 1fr)` where a grid track must shrink.
- Hiding important content on small screens instead of prioritising and restructuring it; viewport size does not reveal user intent.
- Using `user-scalable=no` or maximum-scale restrictions, which can block zoom and harm accessibility.
- Treating responsive layout as only screen width. Consider pointer/`hover` media features, reduced motion, contrast, font scaling and network cost of responsive images.
- Testing only with a device emulator. Real-device touch, browser chrome and font metrics still need checks.

## Sources
- [web.dev — Responsive web design basics](https://web.dev/articles/responsive-web-design-basics)
- [MDN — Responsive design](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design)