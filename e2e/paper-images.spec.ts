import { expect, test, type Locator } from "@playwright/test";

const post = "/posts/2026/merge-mining";
const assets = "/assets/blog/2026/merge-mining";
const colorCover = `${assets}/merge-mining-cover.png`;
const paperCover = `${assets}/merge-mining-cover-dc1.png`;

async function expectImage(image: Locator, path: string) {
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate((element: HTMLImageElement) =>
    element.complete && element.naturalWidth > 0 ? new URL(element.currentSrc).pathname : "",
  )).toBe(path);
}

test("Paper covers load on first visit, persist on /blog, and follow the reader into a post", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(new URL(request.url()).pathname));
  const coverLink = page.locator(`a[href="${post}"]`).filter({ has: page.getByRole("img") });

  await page.goto("/?theme=paper");
  await expectImage(coverLink.getByRole("img"), paperCover);
  await page.goto("/blog");
  await expectImage(coverLink.getByRole("img"), paperCover);
  await coverLink.click();
  const hero = page.getByRole("img", { name: /^Cover image for / });
  await expectImage(hero, paperCover);
  expect(requests).not.toContain(colorCover);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /merge-mining-preview\.jpg$/);

  await page.getByRole("button", { name: "Paper theme" }).click();
  await expectImage(hero, colorCover);
});

test("Paper previews preserve keyboard focus and captions for numbered and plain images", async ({ page }) => {
  await page.goto(`${post}?theme=paper`);
  const figure = page.locator("figure#fig-dual-target-check");
  const numbered = figure.getByRole("button", { name: /^Open preview:/ });
  await numbered.press("Enter");
  const dialog = page.getByRole("dialog");
  await expectImage(dialog.getByRole("img"), `${assets}/merge-mining-dual-target-check-dc1.png`);
  await expect(dialog.locator("figcaption")).toContainText("Figure 2:");
  await page.keyboard.press("Escape");
  await expect(numbered).toBeFocused();

  await page.locator("details#mempool-space-block-948433-details summary").click();
  const plain = page.getByRole("button", { name: /^Open preview: Block 948,433 coinbase on mempool.space/ });
  const paper = `${assets}/mempool-space-block-948433-details-dc1.png`;
  await expectImage(plain, paper);
  await plain.press("Enter");
  await expectImage(dialog.getByRole("img"), paper);
  await page.keyboard.press("Escape");
  await expect(plain).toBeFocused();

  await page.getByRole("button", { name: "Paper theme" }).click();
  await plain.click();
  await expectImage(dialog.getByRole("img"), `${assets}/mempool-space-block-948433-details.png`);
});
