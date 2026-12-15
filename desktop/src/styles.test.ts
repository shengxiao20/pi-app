import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const styles = readFileSync(join(process.cwd(), "src", "styles.css"), "utf8");

describe("desktop layout", () => {
  it("keeps keyboard focus visibly distinct from the selected navigation item", () => {
    expect(styles).toMatch(
      /button:focus-visible,[\s\S]*?textarea:focus-visible\s*\{[^}]*outline:\s*3px solid #ba4b2f/s,
    );
  });

  it("uses one scrollable Tags/session navigation surface", () => {
    expect(styles).toMatch(
      /\.workspace-navigation\s*\{[\s\S]*?grid-template-rows:\s*40px auto minmax\(0,\s*1fr\)/s,
    );
    expect(styles).toMatch(/\.session-list\s*\{[^}]*overflow-y:\s*auto/s);
    expect(styles).toMatch(/\.recents\s*\{[^}]*overflow:\s*hidden/s);
    expect(styles).toMatch(
      /\.session-copy strong\s*\{[^}]*text-overflow:\s*ellipsis/s,
    );
  });

  it("uses system typography and compact icon-based sidebar controls", () => {
    expect(styles).toMatch(
      /:root\s*\{[^}]*font-family:\s*-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif/s,
    );
    expect(styles).toMatch(
      /\.session-status\.is-running\s*\{\s*color:\s*#3677a8/s,
    );
    expect(styles).toMatch(
      /\.notification-toggle svg\s*\{[^}]*stroke:\s*currentColor/s,
    );
    expect(styles).toMatch(/\.new-tag-form\s*\{[^}]*display:\s*flex/s);
  });

  it("matches session inline rename typography to the session title", () => {
    expect(styles).toMatch(
      /\.session-copy \.inline-rename\s*\{[^}]*align-self:\s*center[^}]*font-size:\s*13px[^}]*font-weight:\s*700[^}]*line-height:\s*16px/s,
    );
  });

  it("styles the rename control as an icon button", () => {
    expect(styles).toMatch(/\.rename-session\s*\{[^}]*height:\s*25px/s);
    expect(styles).toMatch(/\.rename-session svg\s*\{[^}]*width:\s*14px/s);
  });

  it("styles the composer action as a right-aligned icon button", () => {
    expect(styles).toMatch(
      /\.composer-footer\s*\{[^}]*justify-content:\s*flex-end/s,
    );
    expect(styles).toMatch(
      /\.composer-action\s*\{[^}]*height:\s*32px[^}]*width:\s*32px/s,
    );
    expect(styles).toMatch(
      /\.composer-action svg\s*\{[^}]*fill:\s*currentColor/s,
    );
  });

  it("styles slash-command completion as a selectable listbox", () => {
    expect(styles).toMatch(
      /\.slash-commands\s*\{[^}]*max-height:\s*200px[^}]*overflow-y:\s*auto/s,
    );
    expect(styles).toMatch(
      /\.slash-commands \[aria-selected="true"\] button,[\s\S]*?background:\s*#e4e9ec/s,
    );
  });

  it("aligns the title, conversation, and composer within one centered width", () => {
    expect(styles).toMatch(
      /\.workspace-header,\s*\.conversation,\s*\.composer\s*\{[^}]*margin:\s*0 auto[^}]*max-width:\s*1360px[^}]*min-width:\s*0[^}]*width:\s*100%/s,
    );
    expect(styles).toMatch(
      /\.message > div\s*\{[^}]*flex:\s*1[^}]*min-width:\s*0/s,
    );
    expect(styles).toMatch(/\.workspace-header\s*\{[^}]*display:\s*grid/s);
    expect(styles).toMatch(
      /\.workspace-title h1\s*\{[^}]*font-size:\s*clamp\(28px, 2vw, 32px\)[^}]*overflow-wrap:\s*anywhere[^}]*-webkit-line-clamp:\s*2/s,
    );
  });

  it("stacks the equally sized controls in a right-aligned toolbar", () => {
    expect(styles).toMatch(
      /\.workspace-toolbar\s*\{[^}]*display:\s*flex[^}]*flex-direction:\s*column[^}]*justify-self:\s*end/s,
    );
    expect(styles).toMatch(
      /\.model-trigger\s*\{[^}]*justify-content:\s*center[^}]*min-height:\s*32px[^}]*width:\s*100%/s,
    );
    expect(styles).toMatch(
      /\.tool-visibility-toggle\s*\{[^}]*cursor:\s*pointer[^}]*min-height:\s*32px[^}]*white-space:\s*nowrap/s,
    );
    expect(styles).toMatch(
      /\.tool-visibility-toggle input\s*\{[^}]*accent-color:\s*#3d586d/s,
    );
    expect(styles).toContain(".tool-visibility-toggle input:focus-visible");
  });

  it("places an accessible native workspace picker beside the truncated path", () => {
    expect(styles).toMatch(
      /\.workspace-path-row\s*\{[^}]*align-items:\s*center[^}]*display:\s*flex/s,
    );
    expect(styles).toMatch(
      /\.choose-workspace\s*\{[^}]*cursor:\s*pointer[^}]*height:\s*26px/s,
    );
    expect(styles).toMatch(
      /\.choose-workspace:focus-visible\s*\{[^}]*outline:/s,
    );
    expect(styles).toMatch(
      /\.choose-workspace svg\s*\{[^}]*stroke:\s*currentColor/s,
    );
  });

  it("styles the explicit older-history control", () => {
    expect(styles).toMatch(
      /\.load-older-history\s*\{[^}]*cursor:\s*pointer[^}]*margin:\s*0 auto 18px/s,
    );
  });

  it("styles an ellipsized target beside each tool invocation", () => {
    expect(styles).toMatch(
      /\.tool summary code\s*\{[^}]*text-overflow:\s*ellipsis[^}]*white-space:\s*nowrap/s,
    );
  });

  it("fills the viewport beside a bounded resizable sidebar", () => {
    expect(styles).toMatch(
      /grid-template-columns:\s*var\(--sidebar-width, 280px\) minmax\(0, 1fr\)/,
    );
    expect(styles).toMatch(
      /\.sidebar-resize-handle\s*\{[^}]*left:\s*calc\(var\(--sidebar-width, 280px\) - 4px\)[^}]*position:\s*absolute[^}]*width:\s*8px/s,
    );
    expect(styles).toMatch(
      /\.sidebar-resize-handle::after\s*\{[^}]*left:\s*50%[^}]*transform:\s*translateX\(-50%\)[^}]*width:\s*1px/s,
    );
    expect(styles).toMatch(
      /\.sidebar-resize-handle:focus-visible\s*\{[^}]*outline:\s*none/s,
    );
    expect(styles).not.toMatch(
      /\.sidebar-resize-handle\s*\{[^}]*(border-left|border-right):/s,
    );
    expect(styles).toMatch(
      /@media \(max-width: 700px\)\s*\{[\s\S]*?\.sidebar-resize-handle\s*\{[^}]*display:\s*none/s,
    );
  });

  it("keeps the composer in a shrinkable viewport and adapts to narrow displays", () => {
    expect(styles).toMatch(
      /\.app-shell\s*\{[^}]*grid-template-rows:\s*minmax\(0,\s*1fr\)/s,
    );
    expect(styles).toMatch(/\.sidebar\s*\{[^}]*min-height:\s*0/s);
    expect(styles).toMatch(
      /@media \(max-width: 700px\)\s*\{[\s\S]*?grid-template-rows:\s*minmax\(0,\s*38vh\) minmax\(0,\s*1fr\)/,
    );
    expect(styles).toMatch(/@media \(max-height: 760px\)/);
  });
});
