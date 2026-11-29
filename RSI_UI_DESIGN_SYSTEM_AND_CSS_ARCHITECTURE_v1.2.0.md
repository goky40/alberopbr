# RSI UI Design System and CSS Architecture v1.2.0

**Project:** Alber OPBR × Roblox Support Intelligence  
**Applies to:** Gateway, Workspace, Case Manager, Objective Dashboards, RSI Analysis Dashboard, Support, Operator Dashboard, and AI views  
**Status:** Mandatory presentation-layer specification for future UI work

---

## 1. Why CSS is a separate project layer

HTML defines semantic structure and content. JavaScript controls state, events, navigation, and business behavior. CSS controls visual design, layout, responsive behavior, RTL/LTR presentation, motion, and accessibility presentation.

The existing public page uses Tailwind utility classes loaded from a CDN and has inline CSS rules inside `index.html`. That explains why the first plan mentioned HTML and JavaScript more explicitly than standalone CSS. It does not mean CSS is unnecessary. The master plan makes CSS an explicit, independently built layer.

Do not put the entire design system into the HTML `<style>` tag, and do not implement normal layout styling through JavaScript inline style assignments.

## 2. Target source and output structure

Adapt the exact paths after inspecting the actual local workspace and `.gitignore`. Do not create two competing sources of truth.

Recommended source layout. These files must live in one tracked canonical CSS source location; do not maintain a hidden copy and a public copy that can drift. CSS source is not secret and should normally be committed to the project repository:

```text
styles/
  tokens.css
  reset.css
  base.css
  layout.css
  components.css
  gateway.css
  workspace.css
  dashboard.css
  rtl.css
  responsive.css
  accessibility.css

assets/
  css/
    rsi.min.css          # generated production artifact only
```

If the project keeps canonical source in a private local source directory, make sure that directory is backed up and the build is reproducible. Do not commit private user exports, credentials, or secrets. CSS source is not a secret and must not be confused with production JavaScript obfuscation.

The public `index.html` should load the generated stylesheet, for example:

```html
<link rel="stylesheet" href="assets/css/rsi.min.css?v=1.1.0">
```

Use the actual release/cache-busting identifier at build time.

## 3. CSS module responsibilities

| File | Responsibility |
|---|---|
| `tokens.css` | Semantic color, typography, spacing, radius, shadow, motion, and z-index tokens |
| `reset.css` | Box sizing and predictable browser defaults |
| `base.css` | Body, typography, links, controls baseline, text selection, focus defaults |
| `layout.css` | Application shell, header, sidebar, page container, columns, panels |
| `components.css` | Buttons, cards, badges, inputs, selects, tables, tabs, dialogs, drawers, toasts, steppers |
| `gateway.css` | Guided intake, objective cards, stage progress, explanation panels |
| `workspace.css` | Workspace home, case list, switcher, filters, case header, objective navigation |
| `dashboard.css` | RSI analysis cards, evidence ledger, findings, timeline, source detail, filters |
| `rtl.css` | RTL-specific adjustments using logical CSS properties wherever possible |
| `responsive.css` | Tablet/mobile adaptation, wrapping, stacking, overflow prevention |
| `accessibility.css` | Focus visibility, reduced motion, high contrast, larger target sizes |

## 4. Design tokens

Use CSS custom properties rather than scattered literal colors and spacing values.

A starting token set (values are proposed defaults; verify contrast and tune against the existing brand before finalizing):

```css
:root {
  color-scheme: dark;

  --rsi-bg: #060911;
  --rsi-surface: #0e1424;
  --rsi-surface-raised: #121b2d;
  --rsi-surface-muted: #070a13;

  --rsi-text: #f1f5f9;
  --rsi-text-muted: #94a3b8;
  --rsi-border: #263449;

  --rsi-primary: #06b6d4;
  --rsi-success: #10b981;
  --rsi-warning: #f59e0b;
  --rsi-danger: #ef4444;
  --rsi-info: #60a5fa;

  --rsi-font-ui: "Cairo", system-ui, sans-serif;
  --rsi-font-mono: "JetBrains Mono", ui-monospace, monospace;

  --rsi-space-1: 0.25rem;
  --rsi-space-2: 0.5rem;
  --rsi-space-3: 0.75rem;
  --rsi-space-4: 1rem;
  --rsi-space-5: 1.25rem;
  --rsi-space-6: 1.5rem;
  --rsi-space-8: 2rem;

  --rsi-radius-sm: 0.5rem;
  --rsi-radius-md: 0.75rem;
  --rsi-radius-lg: 1rem;
  --rsi-radius-xl: 1.25rem;

  --rsi-shadow-card: 0 12px 28px -16px rgb(0 0 0 / 55%);
  --rsi-duration-fast: 140ms;
  --rsi-duration-normal: 200ms;
  --rsi-ease-standard: cubic-bezier(0.2, 0, 0, 1);
}
```

Define tokens semantically. Do not use success green for a warning merely because it looks attractive. Do not use color alone to communicate status; pair it with text/icon/shape.

## 5. Class naming and boundaries

Use `.rsi-*` for new components and layouts. Examples:

- `.rsi-app-shell`
- `.rsi-sidebar`
- `.rsi-case-switcher`
- `.rsi-gateway-step`
- `.rsi-objective-card`
- `.rsi-dashboard-grid`
- `.rsi-evidence-row`
- `.rsi-timeline-event`
- `.rsi-status--warning`

Rules:

- Do not style every generic `div`, `section`, or `button` globally in a way that breaks legacy UI.
- Avoid overly specific selectors and `!important` except for documented compatibility fixes.
- Keep component classes independent from JavaScript state names. Use explicit state classes or `data-state` attributes.
- Do not put usernames, emails, ticket IDs, or other user data into CSS class names or selectors.
- Do not use dynamically generated CSS to expose private data.

## 6. RTL and LTR

The document should preserve its language and direction attributes. Use logical properties by default:

```css
.rsi-panel {
  padding-inline: var(--rsi-space-4);
  margin-inline-start: 0;
  border-inline-start: 1px solid var(--rsi-border);
}
```

Avoid hard-coded `left`/`right` for general layout. Use direction-aware icon placement and text alignment. Technical values such as hashes, IPs, timestamps, IDs, and email addresses may use `direction: ltr` with `unicode-bidi: isolate` so Arabic text does not reorder them.

Test Arabic RTL and English/Filipino/Indonesian LTR independently. Do not assume changing `dir` alone fixes every layout.

## 7. Responsive behavior

Use content-first breakpoints and test the actual layouts. Suggested starting points (adjust based on real content):

- Small: up to 639px — single column, compact navigation, stacked cards.
- Medium: 640–1023px — two-column dashboard where space allows, collapsible sidebar.
- Large: 1024px and above — persistent sidebar and multi-column dashboard.
- Wide: 1440px and above — constrain reading width; do not stretch dense tables indefinitely.

Mandatory checks:

- No horizontal page overflow.
- No clipped dialogs/drawers.
- No overlapping fixed and sticky elements.
- Forms remain usable with mobile keyboards.
- Tables have a deliberate responsive mode (stacked rows, controlled horizontal scroller, or detail view).
- Case switcher and navigation remain reachable.

## 8. Component states

Every interactive component must define:

- Default.
- Hover (where applicable).
- Focus-visible.
- Active/pressed.
- Selected.
- Disabled.
- Loading.
- Error.
- Empty.
- Success/confirmation.

A disabled Continue button must explain the missing requirement. A loading indicator must not hide the current case identity. Empty analysis cards must state that analysis has not run or that the source data was not found.

## 9. Motion and accessibility

- Use small, consistent transitions; do not animate every element.
- Never use motion to communicate a required fact by itself.
- Support `prefers-reduced-motion: reduce`.
- Preserve visible keyboard focus.
- Use sufficient contrast and readable sizes.
- Avoid text-only tiny controls and ensure practical touch targets.
- Do not set `outline: none` without a visible replacement.
- Do not trap focus incorrectly in dialogs/drawers.

## 10. Legacy Tailwind and inline CSS migration

Current baseline: `index.html` contains inline styles and Tailwind CDN usage.

Migration must be incremental:

1. Inventory existing Tailwind classes and inline style selectors.
2. Identify which styles are used by legacy modules.
3. Implement the new app shell and new Gateway/workspace/dashboard using `.rsi-*` CSS classes.
4. Verify visual and functional parity for each migrated feature.
5. Move legacy styles into modular CSS without changing behavior.
6. Remove duplicate inline rules only after confirming no dependent element remains.
7. Remove Tailwind CDN only after an automated/static scan proves no required Tailwind utility classes remain, or after a local compiled Tailwind stylesheet replaces the runtime CDN.
8. Re-test the entire application after each removal.

Do not perform a one-step global CSS rewrite that breaks existing tables, forms, modals, tabs, or AI chat.

## 11. CSS build pipeline

CSS has its own build pipeline, separate from JavaScript bundling and obfuscation:

`CSS source modules → CSS validation → concatenate/bundle → minify → assets/css/rsi.min.css → browser tests`

Requirements:

- Use a deterministic build tool already available in the repository, or select a small dependency only when justified.
- Pin Node.js and CSS build/minification dependency versions in project configuration and a committed lockfile. Do not rely on unpinned one-off `npx --yes` downloads.
- Keep production CSS generated, not manually edited.
- Disable public source maps unless explicitly approved.
- Fail the build on missing imports or invalid CSS.
- Verify the generated CSS hash/size and that HTML links to the expected version.
- Do not claim CSS is "encrypted" or "obfuscated"; CSS is delivered to the browser and is inspectable. Minification is for delivery/performance, not secrecy.

## 12. Relationship to JavaScript

JavaScript owns behavior:

- Gateway state machine.
- Case CRUD and switching.
- Objective routing.
- Engine invocation.
- Evidence and timeline data.
- AI context handoff.

CSS owns presentation:

- Layout and responsive behavior.
- Colors, typography, spacing, borders, shadows.
- Transitions and visual state feedback.
- RTL/LTR visual rules.

HTML owns semantic structure and accessible labels.

Do not generate CSS strings inside JavaScript for ordinary interface styling. Use classes and data-state attributes. Dynamic progress values may use a CSS custom property set on a specific component when necessary.

## 13. CSS test and acceptance checklist

- [ ] Every new view uses the shared tokens and components.
- [ ] CSS source is modular and has one canonical source location.
- [ ] No duplicate/conflicting selectors have been introduced unnecessarily.
- [ ] No missing CSS imports or assets.
- [ ] Production HTML loads the generated minified stylesheet.
- [ ] CSS output is generated reproducibly from source.
- [ ] Arabic RTL passes desktop/tablet/mobile visual checks.
- [ ] English/Filipino/Indonesian LTR pass visual checks.
- [ ] Keyboard focus is visible.
- [ ] Reduced motion is respected.
- [ ] No horizontal overflow or overlapping content.
- [ ] Legacy forms, forensic tables, tabs, modals, and AI chat still render correctly.
- [ ] CSS changes do not alter business logic or case data.
- [ ] Old inline/Tailwind styling is removed only after parity verification.

## 14. Definition of Done

CSS work is complete only when:

1. Canonical CSS source files exist and are documented.
2. The new interface is built with reusable components and semantic tokens.
3. The production CSS file is generated and minified.
4. The production HTML references the exact generated CSS version.
5. Visual, RTL/LTR, responsive, accessibility, and regression tests pass.
6. Legacy CSS/Tailwind dependencies are either safely migrated or explicitly documented as retained.
7. No CSS rule is used to fake data, conceal errors, or replace application-state validation.


## Full email display requirement (RSI v1.3.0 product decision)

Email addresses and payer/billing email addresses must be rendered in full in the owning customer's case view and the authorized operator dashboard. Do not apply star masking, ellipsis truncation, or CSS-based concealment to these values. Use direction-safe styling (`direction:ltr; unicode-bidi:isolate`) so full addresses remain legible inside RTL layouts. Do not apply `text-overflow: ellipsis`, `max-width` clipping, overflow hiding, or truncation to complete email or payer-email values. CSS must not make access decisions; the authenticated API supplies only records the current customer/operator is authorized to view.
