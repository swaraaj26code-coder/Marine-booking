import { expect, test } from "@playwright/test";

test("seafarer searches, books, pays; desk tickets; seafarer tracks and cancels", async ({ page }) => {
  page.on("dialog", (d) => d.accept());

  await page.goto("/");
  await page.getByRole("link", { name: /Dakar → Las Palmas/ }).click();
  await expect(page.getByText("MARINE FARE", { exact: true })).toBeVisible();
  await expect(page.getByText("Save $25 vs public")).toBeVisible();
  await page.getByRole("link", { name: "Book", exact: true }).first().click(); // cheapest = marine $240

  await page.getByLabel("First name(s)").fill("Mamadou");
  await page.getByLabel("Surname").fill("Diop");
  await page.getByLabel("Email (for your e-ticket)").fill("m.diop@example.com");
  await page.getByLabel("Mobile / WhatsApp").fill("+221 77 123 45 67");
  await page.getByLabel("Nationality").fill("Senegal");
  await page.getByLabel("Passport number").fill("A1234567");
  await page.getByLabel("Vessel name", { exact: true }).fill("MV Ocean Star");
  await page.getByLabel("CDC / Seaman's Book number").fill("SN998877");
  await page.getByLabel(/Letter of Guarantee/).check();
  await page.getByRole("button", { name: "Continue to payment" }).click();

  await expect(page).toHaveURL(/\/booking\/MB-\d+\/pay$/);
  const ref = page.url().match(/MB-\d+/)![0];
  await page.getByLabel("Name on card").fill("Mamadou Diop");
  await page.getByLabel("Expiry (MM/YY)").fill("12/30");
  await page.getByLabel("CVC").fill("123");
  await page.getByRole("button", { name: "4000 0000 0000 0002" }).click();
  await page.getByRole("button", { name: "Pay $265" }).click();
  await expect(page.getByText("Card declined")).toBeVisible();

  await page.getByRole("button", { name: "4242 4242 4242 4242" }).click();
  await page.getByRole("button", { name: "Pay $265" }).click();
  await expect(page).toHaveURL(new RegExp(`/booking/${ref}$`));
  await expect(page.getByText("Paid, ticketing").first()).toBeVisible();
  await expect(page.getByText("Notifications sent (3)")).toBeVisible();

  await page.getByRole("link", { name: "Marine desk" }).click();
  const row = page.getByRole("row", { name: new RegExp(ref) });
  await row.getByRole("button", { name: "Issue ticket" }).click();
  await expect(row).toContainText("Ticketed");

  await page.getByRole("link", { name: "My booking" }).click();
  await page.getByLabel("Booking reference").fill(ref.toLowerCase());
  await page.getByRole("button", { name: "Find booking" }).click();
  await expect(page.getByText("PNR:")).toBeVisible();
  await expect(page.getByText(`E-ticket issued for ${ref}`)).toBeVisible();

  await page.getByRole("button", { name: "Cancel booking" }).click();
  await expect(page.getByText("Refunded $190")).toBeVisible(); // $240 fare − $50 marine refund fee
  await expect(page.getByText("Notifications sent (5)")).toBeVisible();
});
