import { devices, expect, test } from "@playwright/test"

/**
 * 見た目の回帰テスト（スクリーンショット比較）。
 *
 * `npm run test:visual` で実行し、基準画像と比べて差分があれば失敗する。
 * 見た目を意図的に変えたら `npm run test:visual:update` で基準画像を撮り直してコミットする。
 *
 * 基準画像はフォント等の環境差を受けるため、OS ごとに別ファイルで保存される
 * （specs/visual.spec.ts-snapshots/*-linux.png など）。
 */

const pages = [
  { name: "home", path: "/" },
  { name: "article", path: "/notes/sample-article" },
]

// スマホは画面幅を狭めるだけでなく、タッチ操作・モバイル判定も含めて再現する
// （幅だけ変えた PC ブラウザでは、スマホ用のメニューボタンなどが正しく出ない）
const viewports = {
  desktop: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } },
  mobile: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } },
}

for (const [vpName, vp] of Object.entries(viewports)) {
  test.describe(vpName, () => {
    const { defaultBrowserType: _ignored, ...contextOptions } = vp
    test.use(contextOptions)

    for (const p of pages) {
      test(`${p.name} (${vpName})`, async ({ page }) => {
        await page.goto(p.path)
        await page.waitForLoadState("networkidle")
        await expect(page).toHaveScreenshot(`${p.name}-${vpName}.png`, {
          fullPage: true,
          // グラフビューは描画位置が毎回揺れるので比較から外す
          mask: [page.locator(".graph")],
        })
      })
    }
  })
}
