import { expect, test } from "@playwright/test"

// サイドバーのメニュー（Quartz の Explorer）が画面幅に応じて使えるかの確認。

test.describe("desktop", () => {
  test.skip(({ isMobile }) => isMobile, "PC 幅のみ")

  test("エクスプローラーが最初から表示されている", async ({ page }) => {
    await page.goto("/notes/sample-article")
    const explorer = page.locator(".explorer .explorer-content")
    await expect(explorer).toBeVisible()
    await expect(explorer.getByRole("link", { name: "Second Article" })).toBeVisible()
  })
})

test.describe("mobile", () => {
  test.skip(({ isMobile }) => !isMobile, "スマホ幅のみ")

  test("ハンバーガーボタンでメニューを開いてページへ移動できる", async ({ page }) => {
    await page.goto("/notes/sample-article")

    const toggle = page.locator("button.mobile-explorer")
    await expect(toggle).toBeVisible()

    await toggle.click()
    const link = page.locator(".explorer .explorer-content").getByRole("link", { name: "Second Article" })
    await expect(link).toBeVisible()

    await link.click()
    await expect(page).toHaveURL(/\/notes\/second-article$/)
    await expect(page.locator("h1.article-title")).toHaveText("Second Article")
  })
})
