import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

test("top bar downloads the MVP deck as a PowerPoint file", async ({ page }) => {
  await page.goto("/");
  const link = page.getByRole("link", { name: /PPT/ });
  await expect(link).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent("download"), link.click()]);
  expect(download.suggestedFilename()).toBe("Marine_Book_Functional_MVP_8_Slides.pptx");
  const bytes = readFileSync((await download.path())!);
  expect(bytes.subarray(0, 2).toString()).toBe("PK"); // a .pptx is a ZIP archive
  expect(bytes.length).toBeGreaterThan(10_000);
});
