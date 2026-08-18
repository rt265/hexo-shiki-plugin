import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("codeblock styles", () => {
  const css = readFileSync(
    new URL("../src/styles/codeblock.css", import.meta.url),
    "utf8",
  );

  it("keeps icon button boxes stable when icons rotate", () => {
    expect(css).toMatch(
      /figure\.shiki \.shiki-tools \.expand \{[\s\S]*width: 2\.1em;[\s\S]*display: flex;/,
    );
    expect(css).toMatch(
      /figure\.shiki \.shiki-tools \.expand svg \{[\s\S]*transform-origin: center;[\s\S]*transition: transform 0\.3s;/,
    );
    expect(css).toMatch(
      /figure\.shiki \.shiki-tools \.expand\.closed svg \{[\s\S]*transform: rotate\(90deg\);/,
    );
    expect(css).toMatch(
      /\.code-expand-btn svg \{[\s\S]*animation: code-expand-key 1\.2s infinite;/,
    );
    expect(css).toMatch(
      /figure\.shiki \.code-expand-btn\.expand-done > svg \{[\s\S]*transform: rotate\(180deg\);/,
    );
  });

  it("keeps the copy notice separated from the copy icon", () => {
    expect(css).toMatch(
      /figure\.shiki \.shiki-tools \.expand ~ \.copy-notice \{[\s\S]*right: 3\.8em;[\s\S]*display: flex;[\s\S]*align-items: center;[\s\S]*line-height: 1;/,
    );
  });

  it("keeps code metadata on the toolbar next to the language", () => {
    expect(css).toMatch(
      /figure\.shiki \.shiki-tools \.code-meta \{[\s\S]*flex: 1 1 auto;[\s\S]*white-space: nowrap;[\s\S]*font-size: 1rem;[\s\S]*Consolas/,
    );
    expect(css).toMatch(
      /figure\.shiki \.shiki-tools \.code-lang \{[\s\S]*margin-left: 75px;/,
    );
  });
});
