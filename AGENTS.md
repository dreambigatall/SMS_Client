<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## ui-sdk

Before using ui-sdk, follow the ui-sdk skill (`.agents/skills/ui-sdk`) and read
`node_modules/@ui-sdk/react/docs/llms.txt`. To build a new component, also search
`node_modules/@ui-sdk/react/docs/core.md` by heading, and read `rendering.md` next to it.

## SchoolHub design system

The UI is moving from Ant Design to a hybrid: ui-sdk for controls, overlays and toasts;
Ant Design for Table, Form (layout and rules), Descriptions, Steps, Empty, Skeleton and Result.

- Build screens from `components/ui`, not from `antd` or `@ui-sdk/react` directly. Add a new
  shared piece to `components/ui` first.
- Inside an Ant Design `<Form.Item>`, use the bare controls (`FormInput`, `FormSelect`,
  `FormMultiSelect`, `FormNumberInput`, `FormDate` (ISO date strings), `FormPassword`,
  `FormCheckbox`, `FormSwitch`, `FormTextarea`): the item draws the label and error. Outside an antd Form, use the labelled fields (`TextField`, `SelectField`…).
- Messages and questions: `toast.success(...)` / `toast.error(...)` and `await confirm({ title })`
  from `components/ui`, not `App.useApp()`'s `message` / `modal`. `OverlayHost` in
  `app/providers.tsx` renders them.
- Colours, type, spacing and the ui-sdk theme live in `design/tokens.css`; Ant Design's theme is
  in `lib/theme.ts`. Their palettes must match (`design/tokens.test.ts` checks). Use the
  variables; don't write raw hex colours in screens.
- Token names avoid Tailwind's theme names: type sizes are `--type-xs` to `--type-4xl`, corners
  `--corner-*`, shadows `--elevation-*`, control heights `--control-sm|md|lg`.
- Pages are roomy: 44px controls, table rows of about 56px, 16px panel corners, 24px between
  panels. Use `size="small"` on `DataTable` only for dense grids (gradebook, attendance). The
  sidebar and top bar keep their own tighter sizes, set at the top of `shell.css`.
- Page pieces: `PageHeader` (the page's one h1, note, actions, optional back link),
  `MetricGrid` + `MetricCard` (numbers on soft fills), and `DataTable` (Ant Design's Table, themed
  by the `Table` tokens in `lib/theme.ts`, no pagination unless passed). Their CSS is in
  `design/patterns.css`. For deletes, `confirm({ …, danger: true, action: () => remove(row) })`
  keeps the dialog busy while `action` runs.
- Screen recipe: `PageHeader`, then `Panel`s (not antd `Card`) with `ui-toolbar` filter rows,
  `MetricGrid`, `DataTable`, `QuickLinks`, `Pager`, `Segmented`, `DateRangeField`, `Avatar`;
  `Badge` instead of `Tag`, `Notice` instead of `Alert`. Take the kept antd parts (`Form`,
  `Descriptions`, `Empty`, `Skeleton`, `Result`, `Steps`) from `components/ui` too.
- Entry pieces: `RadioList` (choices as cards), `TagInput` (short entries), `PointsInput` (marks with
  decimals; the ui-sdk number input snaps to whole steps), `FormDateTime` (date and time in one box),
  `MenuButton` (a button that opens choices), `Facts` (label and value rows), `LoadError` (failed
  load with a retry). `Modal placement="side"` is the replacement for antd `Drawer`.
- Dialogs: `Modal` (title, close button, optional `footer`), not antd `Modal`. Its content
  unmounts on close, so put a form inside in its own component with its own `Form.useForm()`;
  that component draws its buttons in a `ui-modal-foot`. Popconfirm becomes `confirm({ action })`,
  whose `action` throws to show an error in the dialog. `CopyButton` copies and toasts. Row
  buttons sit in a `ui-row-actions`: quiet `sm` buttons, `ui-danger-text` for removes, each
  with an `aria-label` that names the row.
- The look for ui-sdk parts is in `design/components.css`, styled by `data-slot` and state
  attributes. Every button is a pill: `<Button variant="primary|secondary|quiet|danger" size="sm|md|lg">`.
- ui-sdk's icons are files in `public/icons` (not `data:` URLs), ready for a strict CSP. Keep them.
- See every piece at `/design-system` while `npm run dev` runs (dev only), and the signed-in frame
  with a sample account at `/design-system/shell?as=staff|parent|student&path=/dashboard/...`.
- The signed-in layout is `AppFrame` (`components/dashboard/app-frame.tsx`, styles in `shell.css`);
  `DashboardShell` only checks the session around it. The menu comes from `nav-config.tsx`.
- Run `npm test` after changing `components/ui` or `design/`.
