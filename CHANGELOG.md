# Changelog

## 0.4.1

### Extension widgets

- Support session-scoped text widgets above or below the composer, including updates and removal. Terminal-only component factories are ignored.
- Fix errors when extensions call `setWidget`, including the task widget on session startup.

## 0.4.0

### Sessions and model errors

- Add a per-session model picker above `Show tool calls`. Switching models does not change Pi’s global default, and is blocked while the session is running.
- Display final model request errors in the conversation, including when reopening persisted history, without reporting retryable intermediate errors as final failures.

### Launcher

- Add `/app-stop` to stop a verified local Pi App server; stopping interrupts active runs.
- Allow up to 10 seconds for `/app` server startup and poll health less frequently. A ready server is used immediately.

## 0.3.0 (2026-12-13)

### UI and ergonomics refresh

- Expand the main workspace content column from `800px` to a fluid `1360px` track with tighter side gutters, remove secondary inner width caps on messages and tool cards, and fix Flexbox horizontal clipping on long inline code and nested lists.
- Introduce a unified border-radius and layered elevation token system across the sidebar, message cards, user bubbles, collapsible tool cards, floating composer, context menus, and custom scrollbars.
- Compact sidebar session items into single-row elevated cards with hover/focus-revealed rename actions, and align the conversation header title and `Show tool calls` pill toggle onto one row.
- Reduce idle composer height with auto-growing `textarea` sizing (`field-sizing: content`), replace the send icon with a symmetrical circular upward-arrow button, and refine the streaming stop button.
- Replace text-glyph `π` marks with a bespoke 4×4 three-color geometric `<PiMark />` SVG badge in both the sidebar brand header and assistant avatars.
- Align conversation Markdown and composer typography to `13px` terminal density with tighter heading scales, code blocks, and message spacing.

## 0.2.2 (2026-11-11)

### Fixes and performance

- Resolve the host Pi SDK through its package directory and declared ESM export. Fail before server launch when the manifest or SDK entry is missing, including on Windows drive and UNC paths.
- Load Mermaid only when a conversation renders a Mermaid code block, reducing the initial JavaScript payload.

## 0.2.1 (2026-11-10)

### Native workspace selection

- Add a folder button beside the workspace path, with native directory dialogs on macOS and Windows.
- Keep the current workspace when the dialog is cancelled.
- Protect workspace changes from active requests and reject stale workspace pages.
- Package a JavaScript server entry for npm installs, avoiding Node's TypeScript stripping restriction inside `node_modules`.
- Accept Windows drive and UNC paths for clipboard images.
- Use cross-platform npm start scripts and reject static-file paths on other Windows drives.

### BREAKING CHANGE: Pi RPC + Tauri desktop app → Pi SDK + AG-UI + web

Pi App replaces its native desktop architecture with a local web app.
This release does not continue the Tauri desktop runtime or Pi RPC subprocess transport.

- **Agent runtime:** The Pi TypeScript SDK runs directly in a Node.js service instead of a Pi RPC subprocess.
- **Client transport:** AG-UI streams run events to the browser. Separate HTTP APIs handle workspace and session operations.
- **User interface:** A browser replaces the Tauri desktop window. Tauri, Rust binaries, and platform installers are no longer included.

The npm package name remains `pi-native-app`, but the current package launches the web app.
See [Start here](README.md#start-here) for current requirements and launch instructions.

### Keep the previous desktop app

Install a specific older release if you want the Pi RPC + Tauri desktop app:

```sh
pi install npm:pi-native-app@0.1.15
```

Version `0.1.15` is the published desktop release.
Do not use the unversioned install command if you need the previous desktop architecture.

### Refactor: 14,611 fewer lines

The refactor PR reports **+6,490 / -21,101 lines**:

- Added: **6,490 lines**.
- Removed: **21,101 lines**.
- Net change: **−14,611 lines**.

The architecture replacement removes substantially more code than it adds.
The app no longer maintains the native desktop runtime and Pi RPC launcher.
These figures describe the PR diff, not total source code size or runtime performance.
