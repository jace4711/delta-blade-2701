# Repository Guidelines

Always use the [Blood skill](.agents/skills/blood/SKILL.md) when working with Blood code.

Other AIs work on this game at the same time. Before you start on something, read [the notes between the AIs](openwiki/ai-notes.md) and add a short line on what you are changing. Remove it when you are done.

Before working on the campaign, read [Jace’s feedback](openwiki/campaign-feedback.md).

## Project Structure

Delta Blade 2701 is a local multiplayer sword-fighting game written in Blood.
`workspace.blood` groups the packages. Each package declares its dependencies
in `package.blood`.

- Put shared simulation logic in `sim/` and robot controllers in `bots/`.
- Use `game/` for the Playlet frame loop, input handling, and rendering.
- Keep browser integration in `web/`. It contains the Blood entry point,
  HTML template, JavaScript gamepad support, and SVG icon.
- Use `headless/` for execution without a browser and `tools/` for Node scripts.

## Build and Run

Always use the project’s Nix dev shell for builds and tests when one is
available for your platform.

On Apple Silicon Macs, run `nix develop` for Node.js 24, Blood, and the
WebAssembly tools. Elsewhere, use Node.js 24 or newer. On Linux, put the `blood`
executable on your PATH. Run commands from the repository root.

- `npm run build` fetches Blood packages, compiles `delta_blade_2701.web` to WebAssembly,
  and copies the browser assets into `build/web/`.
- `npm start` serves the built game. Open the address printed by the server.
- `npm test` runs the full LAN and Blood suites. Agents use the scoped commands below.

Rebuild after changing source files or assets. The build replaces
`build/web/`, so edit the originals and keep generated files out of Git.

## Coding Style

Indent Blood with four spaces. Match namespaces to package names, such as
`delta_blade_2701.game`. Use PascalCase for types and uppercase names for constants.
In JavaScript, use two spaces, ES modules, double quotes, semicolons, and
camelCase functions such as `watchPads`. No formatter or lint script is configured.

## Testing

Choose the smallest set of tests that covers the changed behavior, affected
callers, and relevant edge cases. Run only those tests and confirm the intended
tests ran. Skip full suites and end-to-end runs. Humans play the game to verify
the complete experience.

- For Blood, run `node tools/test.mjs -k "running starts and stops quickly"`
  with a name or substring relevant to the change. Add `--list` to preview matches.
- For LAN, run `npm ci` if dependencies are missing and `npm run build` if
  `build/web/game.wasm` is missing or stale. Then run
  `node --test --test-name-pattern="guest input" tools/lan.test.mjs`
  with the relevant name pattern.
- For browser changes, rebuild and check only the affected controls or rendering.

Write tests beside the Blood code they exercise and name them after observable
behavior. For movement changes, cover normal input and arena boundaries.

## Commits

Run `git pull --rebase origin main` before every small change. Commit each
change and push it directly to `main`. Do not open pull requests.

Run `git pull --rebase origin main` immediately before every push. If the
rebase brings in changes that affect your work, rerun the relevant tests
even if there are no conflicts. Push only after those tests pass.
If Git rejects the push because `main` advanced, repeat these steps until
the push succeeds. Never force-push to `main`.

If any rebase stops for conflicts, resolve them while preserving other
agents' changes. Stage the resolved files and run `git rebase --continue`.
Repeat until the rebase finishes, then rerun the relevant tests. Once they
pass, follow the push instructions above.

The initial commit uses an imperative summary. Sign commits and use
Conventional Commit subjects such as `fix(game): clamp movement at arena edges`.
In your final report, describe the behavior change, list checks
run, link relevant issues, and include a screenshot for visible changes.

## Maintaining OpenWiki

Keep all project documentation and its supporting assets in `openwiki/`.
Update an existing wiki page when it covers the topic. Otherwise, add a page
through the OpenWiki skill. Keep the root `README.md` limited to the project
title and wiki links. Do not create a separate `docs/` tree or standalone
guides elsewhere. Keep agent instructions and skills in their required locations.

This repository uses the contributor's current agent for wiki updates. The
schedule mentioned in the generated block below does not apply here.
Use the [OpenWiki skill](.agents/skills/openwiki/SKILL.md) in update mode for
documentation requests and whenever a change affects documented behavior.
Commit any source changes before running the update. Review and commit any
wiki changes on the same branch. If OpenWiki MCP is unavailable, report the
pending refresh. Do not configure provider keys or run initialization again.

<!-- OPENWIKI:START -->

## OpenWiki

This repository has a generated `openwiki/` evidence index. It is optional just-in-time context, not required startup reading.

- Do not enumerate, preload, or search wikis at task start. Use retrieval when the user asks for it, when unfamiliar architecture or dependency behavior materially affects the task, or when source inspection leaves an important uncertainty. Stop once the question is grounded.
- When those conditions apply and OpenWiki retrieval tools are available, use `openwiki_search` for just-in-time context and `openwiki_read` for the relevant complete sections. If search returns `workspace_required`, ask which listed workspace to use and retry with its ID.
- Use `openwiki_list_workspaces` or `openwiki_list_wikis` when workspace membership itself needs to be discovered.
- If the retrieval tools are unavailable, read `openwiki/quickstart.md` and follow its links to the relevant pages.
- Treat source code and tests as authoritative. A brief's unknowns and review items are verification gaps, not automatic requirements.
- Prefer the narrowest quiet validation that proves the changed behavior. Preserve complete failure output.

The scheduled OpenWiki GitHub Actions workflow refreshes the repository wiki. Do not hand-edit generated OpenWiki pages unless explicitly asked; prefer updating source code/docs and letting OpenWiki regenerate.

<!-- OPENWIKI:END -->
