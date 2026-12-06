# Spline: the interaction work, the demos, the guide and the site

Date: 2026-12-06. Owner: Joe Gaudet. Status: accepted.

This plan takes Spline to 1.0. It adds the interaction work, the demos, the guide and the
marketing site to the PRD at
[docs/prd/2026-12-06-spline-plan/](../prd/2026-12-06-spline-plan/index.html). The PRD keeps the
requirements and the work items. This file keeps the 20 decisions of the maintainer and the
milestones of the build. The ADRs in [docs/adr/](../adr/index.html) record the three new technical
decisions.

## The 20 decisions of the maintainer (2026-12-06)

1. Features come first. The site comes after the interaction work, so each demo is live.
2. The hero is a workflow editor, as n8n: typed ports, a palette, connect and run.
3. Real code only. Each demo imports `@spline-ts` packages. A demo exists only when its feature
   exists. There are no mock demos and no videos of planned features.
4. The homepage has no React Flow comparison. The credit stays in the footer notice. The bench
   and its NFR ratios stay.
5. The gallery has an org chart (a tree), a data pipeline DAG, a large graph on WebGL and the
   relational charts.
6. The family demos are a Switchyard statechart, Dovetail multiplayer, a Marquetry AI flow and
   Formwright node forms.
7. The hero is fully editable: drag, connect, delete, add from the palette, undo and Reset.
8. Each demo has full touch support: pan, pinch zoom, drag, connect and box select with a long
   press. A Playwright check runs at 390 px with touch and at 1280 px.
9. Style: the shared Workbench site template (`hero-band`, `site.css`, `site.js`, `llms.txt` and
   the social card, as Dovetail and Lattice), with a dark hero: edges that glow, and a dot grid.
10. Keep magenta `#db2777`.
11. Rich motion (edge flow, layout transitions, fly-to). `prefers-reduced-motion` stops all of
    it.
12. The theme is as on the other sites: it follows the system, and a toggle changes it.
13. The homepage sections: the hero, the gallery, a "no listener" explainer (hover a node and see
    the listeners and the handles mount and unmount), a packages map that Spline draws, a Code tab
    on each demo (the source, read at build time), the install and a quick start.
14. The guide has a live example on each page, a "build a workflow editor" tutorial, and recipes:
    a custom node, a custom edge, save and load, undo, theming and testing.
15. Each demo is also a Jig story with controls. One source feeds both. The story tests use the
    harnesses.
16. The demo page is as in Dovetail: `test-app` `build:demo` writes `docs/site/demo/`. The demo
    components are in `test-app/app/demos/`.
17. The demos load lazily. The hero loads first. Each gallery demo loads when it scrolls into
    view. WebGL and ELK load only for their demos.
18. The family demos use real backends: a Dovetail sync server and a Marquetry model proxy. The
    agent cannot make accounts or keys. So the repo has both servers, each with a fallback: the
    Marquetry demo plays a recorded stream, and the Dovetail demo runs two panes in the page. The
    page never shows a broken demo. Environment variables set the config. The deploy steps are
    for the maintainer (see ADR-0003).
19. One autonomous run makes one draft PR for each milestone, stacked.
20. The maintainer releases 0.1.0 now. The site says "on the bench" until 1.0.

## Milestones

Each milestone is one draft PR. Each PR is on the PR before it.

| Milestone | Work items                                                                                                                                       |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| M0        | This plan, the PRD changelog, ADR-0001 (touch), ADR-0002 (the demo app), ADR-0003 (the demo backend), and WI-21 to WI-23.                        |
| M1        | WI-5, WI-6 (merge of `claude/spline-build`), WI-8 and WI-9, with touch. The NFR-1 listener-count test stays green.                               |
| M2        | WI-10, WI-11, WI-12 and WI-17.                                                                                                                   |
| M3        | WI-13 and WI-14: layout with the ELK worker and the layout animation; the Mermaid, DOT, JSON Canvas and ELK JSON io.                             |
| M4        | WI-7, WI-15 and WI-16.                                                                                                                           |
| M5        | The demo app and the Spline demos: hero, org chart, DAG, large graph and charts. The stories, the Code tabs, the lazy load and the touch checks. |
| M6        | WI-19: the Switchyard viewer and its demo.                                                                                                       |
| M7        | WI-21 to WI-23: the family demos with the servers and the fallbacks.                                                                             |
| M8        | WI-18: the harnesses, the guide, the tutorial and the recipes.                                                                                   |
| M9        | The marketing site `docs/site/index.html` on the template, by decisions 9 to 13 and 17. `pnpm site:gate` passes with no broken link.             |
| M10       | The Workbench PR on joegaudet.github.io, the release kit with `pages: true`, and a changeset that takes the fixed group to 1.0.0.                |

## New work items

- **WI-21 Dovetail multiplayer demo.** Two users edit one flow. The flow store syncs through a
  Dovetail document. The demo connects to the sync server of `servers/sync/` when
  `SPLINE_SYNC_URL` is set. With no server, it runs two panes in the page on the in-page server of
  `@dovetail-ts/server/browser`. Depends on WI-10 and WI-12.
- **WI-22 Marquetry AI flow demo.** A prompt makes a flow. The model streams a flow spec, and
  Spline renders the nodes while they stream. The demo calls the model proxy of
  `servers/model-proxy/` when `SPLINE_MODEL_URL` is set. With no proxy, it plays a recorded
  stream. Depends on WI-13 and WI-14.
- **WI-23 Formwright node forms demo.** Each node of a flow has a Formwright form. A change in a
  form changes the data of its node, and the edges carry the values. Depends on WI-10.

## Rules for each PR

- Write the test first, and see it fail.
- Component, guide and story tests use the harnesses and `@harnessed-ts/should`.
- No suppression.
- A changeset for each changed published package.
- Run `pnpm gate` on Node 24 before each push. Put the pass and fail counts in the PR body.
- Attach screenshots of each UI change in light and dark, at desktop and phone width.
- After each PR, add a PRD changelog row.
- The maintainer approves a change to a root or shared file only where a milestone needs it (the
  `build:demo` script, the demo dependencies and the servers). Each PR body names each such
  change.
- When a PRD decision proves wrong, choose the best fix. Record it in the PRD, in an ADR and in
  the PR.
- Do not merge, tag, release or publish.
