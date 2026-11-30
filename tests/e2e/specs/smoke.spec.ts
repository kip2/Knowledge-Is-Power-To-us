import { expect, test } from "@playwright/test"
import { collectPageErrors } from "./helpers"

// 固定サイト（fixtures/content）に対する基本動作の確認。desktop / mobile の両方で動く。

test("トップページが表示され、エラーが出ない", async ({ page }) => {
  const errors = collectPageErrors(page)
  await page.goto("/")

  await expect(page.locator("h1.article-title")).toHaveText("E2E Fixture Home")
  await expect(page.locator("article")).toContainText("E2E テスト用の固定サイト")
  expect(errors).toEqual([])
})

test("記事ページの主要な要素が描画される", async ({ page }) => {
  const errors = collectPageErrors(page)
  await page.goto("/notes/sample-article")

  await expect(page.locator("h1.article-title")).toHaveText("Sample Article")
  await expect(page.locator("article h2", { hasText: "見出し 2" })).toBeVisible()
  await expect(page.locator(".callout")).toBeVisible()
  await expect(page.locator("article pre code")).toBeVisible()
  await expect(page.locator("article table")).toBeVisible()
  expect(errors).toEqual([])
})

test("記事内リンクで別ページへ移動できる", async ({ page }) => {
  await page.goto("/")
  await page.locator("article a", { hasText: "サンプル記事" }).click()
  await expect(page).toHaveURL(/\/notes\/sample-article$/)
  await expect(page.locator("h1.article-title")).toHaveText("Sample Article")
})
