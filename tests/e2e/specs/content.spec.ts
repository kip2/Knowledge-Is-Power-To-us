import { expect, test } from "@playwright/test"
import { collectPageErrors } from "./helpers"

/**
 * 実際の content/ をビルドしたサイトの巡回チェック（`npm run test:content`）。
 *
 * 記事の中身には依存せず、sitemap.xml に載っている全ページについて
 * 「開ける」「タイトルがある」「コンソールエラーが出ない」だけを確認する。
 */

test("全ページが開けてエラーが出ない", async ({ page, request, baseURL }) => {
  const res = await request.get("/sitemap.xml")
  expect(res.ok()).toBeTruthy()

  // sitemap の <loc> は baseUrl（本番 URL の場合もある）で書かれているので、パスだけ取り出す
  const paths = [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => {
    const url = new URL(m[1].startsWith("http") ? m[1] : `https://${m[1]}`)
    return url.pathname
  })
  expect(paths.length).toBeGreaterThan(0)

  const failures: string[] = []
  for (const path of paths) {
    const errors = collectPageErrors(page)
    const response = await page.goto(new URL(path, baseURL).toString())
    if (!response || !response.ok()) {
      failures.push(`${path}: HTTP ${response?.status()}`)
      continue
    }
    if (!(await page.locator("h1.article-title").count())) failures.push(`${path}: タイトルが無い`)
    for (const e of errors) failures.push(`${path}: ${e}`)
    page.removeAllListeners("console")
    page.removeAllListeners("pageerror")
  }
  expect(failures).toEqual([])
})
