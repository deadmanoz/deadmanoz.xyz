import { expect, it, vi } from "vitest";

import { paperImageFor } from "./paper-image";
import markdownToHtml from "./markdownToHtml";
import { markdownToFeedHtml } from "./rss-markdown";

vi.mock("./paper-images.json", () => ({
  default: {
    "/caf%C3%A9%20cover.png": { paper: "/caf%C3%A9%20cover-dc1.png", width: 1200, height: 630 },
    "/grid&labels.svg": { paper: "/grid&labels-dc1.png", width: 800, height: 400 },
  },
}));

function imageUrls(html: string) {
  return Array.from(html.matchAll(/<img\b[^>]*?\ssrc="([^"]+)"/g),
    ([, url]) => url.replace(/&#x26;|&amp;/gi, "&"),
  );
}

it("preserves image URL suffixes and keeps the canonical image in feeds", async () => {
  const original = "/grid&labels.svg?v=3&zoom=2#labels";
  const paper = "/grid&labels-dc1.png?v=3&zoom=2#labels";
  const markdown = `![Grid](${original})`;
  expect(imageUrls(await markdownToHtml(markdown)).sort()).toEqual([original, paper].sort());
  const feed = await markdownToFeedHtml(markdown, "https://example.com");
  expect(imageUrls(feed)).toEqual([`https://example.com${original}`]);
});

it("renders external images and assets without a verified alternative once", async () => {
  const external = "https://other.example/grid&labels.svg";
  const markdown = `![External](${external})\n\n![Other](/new.png)`;
  expect(imageUrls(await markdownToHtml(markdown))).toEqual([external, "/new.png"]);
});

it("maps cover paths containing spaces and Unicode to the manifest URL", () => {
  expect(paperImageFor("/café cover.png?v=1#header")?.src)
    .toBe("/caf%C3%A9%20cover-dc1.png?v=1#header");
});
