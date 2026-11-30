import type { Page } from "@playwright/test"

/**
 * ページで発生したエラーを集める。テストの最後に `expect(errors).toEqual([])` で確認する。
 *
 * - コンソールの error と未捕捉例外
 * - 同じサイト内のリソースで 400 以上が返ったもの（どの URL かが分かるよう個別に記録する）
 */
export function collectPageErrors(page: Page): string[] {
  const errors: string[] = []
  page.on("console", (msg) => {
    if (msg.type() !== "error") return
    const text = msg.text()
    // 自動リロード用 WebSocket の接続失敗はプレビュー固有のノイズなので無視する
    if (/WebSocket/i.test(text)) return
    // HTTP エラーは下の response ハンドラで URL 付きで記録する
    if (text.startsWith("Failed to load resource")) return
    errors.push(text)
  })
  page.on("pageerror", (err) => errors.push(err.message))
  page.on("response", (res) => {
    const url = new URL(res.url())
    const site = new URL(page.url() || res.url())
    if (url.host === site.host && res.status() >= 400) {
      errors.push(`HTTP ${res.status()}: ${url.pathname}`)
    }
  })
  return errors
}
