import { defineConfig, devices } from "@playwright/test"
import { fileURLToPath } from "node:url"
import { dirname, resolve } from "node:path"

/**
 * E2E テストの設定。
 *
 * 2 種類のサイトを相手にする:
 *   - fixture: tests/e2e/fixtures/content をビルドしたサイト。
 *              記事を追加・変更しても結果が変わらないので、見た目やレイアウトの検証はこちらで行う。
 *   - content: 実際の content/ をビルドしたサイト。
 *              全ページが開けてエラーが出ないかだけを確認する（記事の中身には依存しない）。
 *
 * どちらもリポジトリ直下で `./bootstrap.sh --ci && npm ci` 済みであることが前提。
 */

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, "../..")

const FIXTURE_PORT = 8099
const CONTENT_PORT = 8098

// ローカルでブラウザを別途ダウンロードしたくない場合は、
// PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium のように既存の Chromium を指定できる。
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined
const launchOptions = executablePath ? { executablePath } : {}

const quartzServe = (contentDir: string, outDir: string, port: number, wsPort: number) =>
  [
    "npx quartz build --serve",
    `-d ${contentDir}`,
    `-o ${outDir}`,
    `--port ${port}`,
    `--wsPort ${wsPort}`,
  ].join(" ")

// visual / content プロジェクトは --project で明示したときだけ定義する
// （素の `npx playwright test` や `npm test` では desktop / mobile だけが動く）
// ワーカープロセスは argv を受け取らないので、メインプロセスで決めた値を環境変数で引き継ぐ。
process.env.E2E_SELECTED_PROJECTS ??= process.argv.join(" ")
const selected = process.env.E2E_SELECTED_PROJECTS
const wants = (name: string) => selected.includes(`--project=${name}`) || selected.includes(`--project ${name}`)

export default defineConfig({
  testDir: "./specs",
  outputDir: "./.output/results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { outputFolder: "./.output/report", open: "never" }]],

  expect: {
    toHaveScreenshot: {
      // 割合で許容するとアイコン 1 個の消失すら見逃すので、ピクセル数で厳しめに絞る。
      // 同じマシンで撮り直せば差分は 0 になる（別マシン・CI とは比較しない。README 参照）
      maxDiffPixels: 20,
      animations: "disabled",
    },
  },

  use: {
    baseURL: `http://127.0.0.1:${FIXTURE_PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    launchOptions,
  },

  projects: [
    {
      name: "desktop",
      testIgnore: ["**/visual.spec.ts", "**/content.spec.ts"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 }, launchOptions },
    },
    {
      name: "mobile",
      testIgnore: ["**/visual.spec.ts", "**/content.spec.ts"],
      // iPhone 相当の画面サイズ・タッチ操作を Chromium で再現する
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 }, launchOptions },
    },
    ...(wants("visual")
      ? [
          {
            name: "visual",
            testMatch: "**/visual.spec.ts",
            use: { ...devices["Desktop Chrome"], launchOptions },
          },
        ]
      : []),
    ...(wants("content")
      ? [
          {
            name: "content",
            testMatch: "**/content.spec.ts",
            use: {
              ...devices["Desktop Chrome"],
              baseURL: `http://127.0.0.1:${CONTENT_PORT}`,
              launchOptions,
            },
          },
        ]
      : []),
  ],

  webServer: [
    {
      command: quartzServe("tests/e2e/fixtures/content", "tests/e2e/.output/site-fixture", FIXTURE_PORT, 3099),
      cwd: repoRoot,
      url: `http://127.0.0.1:${FIXTURE_PORT}/`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: { QUARTZ_BASE_URL: `localhost:${FIXTURE_PORT}`, QUARTZ_PAGE_TITLE: "E2E Fixture" },
    },
    ...(wants("content")
      ? [
          {
            command: quartzServe("content", "tests/e2e/.output/site-content", CONTENT_PORT, 3098),
            cwd: repoRoot,
            url: `http://127.0.0.1:${CONTENT_PORT}/`,
            reuseExistingServer: !process.env.CI,
            timeout: 180_000,
            env: { QUARTZ_BASE_URL: `localhost:${CONTENT_PORT}` },
          },
        ]
      : []),
  ],
})
