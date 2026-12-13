import { expect, test } from "@playwright/test";

const API = "http://localhost:8000";
const SHOTS = process.env.SHOTS; // optional folder for screenshots

test.beforeEach(async ({ request, page }) => {
  await request.post(`${API}/api/bridge/reset`);
  await page.goto("/bridge");
  await expect(page.getByTestId("vessel-name")).toHaveText("MV OCEAN STAR");
});

test("command bar and telemetry update live", async ({ page }) => {
  await expect(page.getByText("6WOS4").first()).toBeVisible();
  await expect(page.getByText("9876543")).toBeVisible();
  await expect(page.getByTestId("heading")).toHaveText(/^\d{3}\.\d°$/);
  const position = page.getByTestId("position");
  await expect(position).toContainText(/14° \d\d\.\d{3}' N/);
  await expect(position).toContainText(/017° \d\d\.\d{3}' W/);
  const first = await position.textContent();
  await expect.poll(() => position.textContent(), { timeout: 10_000 }).not.toBe(first); // ship is moving
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/bridge-day.png`, fullPage: true });
});

test("engine telegraph changes the ship's speed", async ({ page, request }) => {
  await page.getByRole("button", { name: "STOP", exact: true }).click();
  await expect(page.getByTestId("telegraph-order")).toHaveText("STOP");
  expect((await (await request.get(`${API}/api/bridge/state`)).json()).telegraph_order).toBe("STOP");
  const sog = async () => parseFloat((await page.getByTestId("sog").textContent()) ?? "0");
  await expect.poll(sog, { timeout: 15_000 }).toBeLessThan(9.5); // slowing down from 10 kn

  await page.getByLabel("Engine order").fill("4");
  await expect(page.getByTestId("telegraph-order")).toHaveText("FULL AHEAD");
  await expect.poll(sog, { timeout: 15_000 }).toBeGreaterThan(10);
});

test("SMCP phrase with edited variables is transmitted and answered", async ({ page }) => {
  await page.getByRole("tab", { name: "Port Operations" }).click();
  await page.getByRole("radio").first().click();
  await page.getByLabel("Time", { exact: true }).fill("1615");
  await page.getByLabel("Draft", { exact: true }).fill("9.1");
  await page.getByRole("button", { name: /Transmit phrase/ }).click();
  await expect(page.getByRole("status")).toContainText("Reply from PORT CONTROL");
  const log = page.getByTestId("vhf-log");
  await expect(log).toContainText("My ETA at berth is 1615 UTC. My draft is 9.1 metres.");
  await expect(log.locator("li").last()).toContainText("PORT CONTROL");
});

test("MAYDAY is refused off channel 16 and acknowledged on 16", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  const vhf = page.getByLabel("VHF", { exact: true });
  await vhf.selectOption("12");
  await expect(page.getByText("LISTENING CH 12")).toBeVisible();
  await page.getByRole("button", { name: "MAYDAY", exact: true }).click();
  await page.getByRole("button", { name: /Transmit phrase · CH 12/ }).click();
  await expect(page.getByRole("status")).toContainText("must be sent on VHF channel 16");

  await vhf.selectOption("16");
  await page.getByRole("button", { name: /Transmit phrase · CH 16/ }).click();
  const last = page.getByTestId("vhf-log").locator("li").last();
  await expect(last).toContainText("MRCC DAKAR");
  await expect(last).toContainText("RECEIVED MAYDAY");
});

test("flag, phonetic and Morse translator plus emergency flags", async ({ page }) => {
  await expect(page.getByTestId("phonetic")).toHaveText("Six · Whiskey · Oscar · Sierra · Fower"); // callsign by default
  await page.getByLabel("Text or callsign").fill("SOS");
  await expect(page.getByTestId("flag-hoist").getByRole("img")).toHaveCount(3);
  await expect(page.getByTestId("phonetic")).toHaveText("Sierra · Oscar · Sierra");
  await expect(page.getByTestId("morse")).toHaveAttribute("aria-label", "... --- ...");
  await page.getByRole("button", { name: "▶ Play Morse" }).click();
  await expect(page.getByRole("button", { name: "▶ Play Morse" })).toBeEnabled({ timeout: 10_000 });

  const oscar = page.getByRole("button", { name: /O · Oscar/ });
  await oscar.click();
  await expect(oscar).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Hoisted: O, Man overboard")).toBeVisible();
});

test("day, night and red-shift bridge modes", async ({ page }) => {
  const bridge = page.getByTestId("bridge");
  const red = page.getByRole("button", { name: "◐ Red" });
  await expect(bridge).toHaveAttribute("data-mode", "day");
  await expect(bridge).toHaveCSS("background-color", "rgb(244, 247, 249)");
  await expect(red).toBeDisabled();

  await page.getByRole("button", { name: "☾ Night" }).click();
  await expect(bridge).toHaveAttribute("data-mode", "night");
  await expect(bridge).toHaveCSS("background-color", "rgb(9, 13, 22)");
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/bridge-night.png`, fullPage: true });

  await red.click();
  await expect(bridge).toHaveAttribute("data-redshift", "true");
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/bridge-redshift.png`, fullPage: true });
});
