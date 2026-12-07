import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { previewAuthHeaders } from "./helpers/preview-auth";

// The run that produces the PR demo MP4 records the browser video at 720p.
test.use({ video: { mode: "on", size: { width: 1280, height: 720 } } });

const TWO_TRANSACTIONS = {
  message: "I found two transactions — shall I log both?",
  hasAction: true,
  transactions: [
    { type: "expense", title: "Iced latte", amount: 15, category: "Food" },
    { type: "expense", title: "Gas station", amount: 40, category: "Transport" },
  ],
};

test("assistant logs every transaction and lets the user edit a price", async ({
  page,
  context,
}) => {
  await context.setExtraHTTPHeaders(previewAuthHeaders());

  // The proposal is stubbed so the demo never depends on provider quota.
  await page.route("**/api/chat", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(TWO_TRANSACTIONS),
    })
  );

  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "Dashboard" })
  ).toBeVisible();

  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Open AI assistant" }).click();
  const dialog = page.getByRole("dialog", { name: "BudgetIQ Assistant" });
  await page.waitForTimeout(500);

  await dialog
    .getByRole("textbox", { name: "Chat message" })
    .fill("I spent $15 on an iced latte and $40 on gas");
  await page.waitForTimeout(400);
  await dialog.getByRole("button", { name: "Send message" }).click();

  // Both transactions from the one message are on screen, not just the first.
  await expect(dialog.getByText("Detected transactions (2)")).toBeVisible();
  await expect(dialog.getByText("Iced latte", { exact: true })).toBeVisible();
  await expect(
    dialog.getByText("Gas station", { exact: true })
  ).toBeVisible();
  await expect(dialog.getByText("$15.00")).toBeVisible();
  await expect(dialog.getByText("$40.00")).toBeVisible();
  await page.waitForTimeout(700);

  // The parsed price can be corrected before saving.
  await dialog
    .getByRole("button", { name: "Edit price for Iced latte" })
    .click();
  await dialog
    .getByRole("spinbutton", { name: "Price for Iced latte" })
    .fill("18");
  await page.waitForTimeout(300);
  await dialog
    .getByRole("button", { name: "Save price for Iced latte" })
    .click();
  await expect(dialog.getByText("$18.00")).toBeVisible();
  await page.waitForTimeout(500);

  await dialog.getByRole("button", { name: "Log 2 transactions" }).click();
  await expect(dialog.getByText("Added 2 transactions")).toBeVisible();
  await expect(dialog.getByText("Iced latte — $18.00")).toBeVisible();
  await expect(dialog.getByText("Gas station — $40.00")).toBeVisible();
  await page.waitForTimeout(700);

  await page.getByRole("button", { name: "Close assistant" }).click();

  // Both rows reached the ledger with the edited amount.
  await expect(
    page.getByRole("cell", { name: "Iced latte", exact: true }).first()
  ).toBeVisible();
  await expect(
    page.getByRole("cell", { name: "Gas station", exact: true }).first()
  ).toBeVisible();
  // Hold the ledger in frame so the recording ends on both saved rows.
  await page
    .getByRole("cell", { name: "Iced latte", exact: true })
    .first()
    .scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);

  const dir = process.env.E2E_DEMO_DIR;
  const video = page.video();
  if (dir && video) {
    fs.mkdirSync(dir, { recursive: true });
    await page.close();
    await video.saveAs(path.join(dir, "assistant-multi-transaction.webm"));
  }
});
