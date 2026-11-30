# E2E / 見た目のテスト

サイトのレイアウト・スタイル・Quartz の設定（`overrides/`）を変えたときに、
壊れていないかを確認するためのテスト。**記事を書くだけなら実行しなくてよい。**

[Playwright](https://playwright.dev/) を使う。依存はルートの `package.json`（Quartz 由来）と分けて、このフォルダに閉じている。

## 準備

リポジトリ直下で Quartz を用意してから、このフォルダの依存を入れる。

```bash
./bootstrap.sh --ci && npm ci        # リポジトリ直下
cd tests/e2e
npm ci
npx playwright install chromium      # テスト用ブラウザを取得（初回のみ）
```

ブラウザをダウンロードしたくない場合は、手元の Chromium を指定してもよい。

```bash
export PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium
```

## 実行

| コマンド | 内容 | CI |
|---|---|---|
| `npm test` | 固定サイトを PC 幅・スマホ幅で開き、表示・リンク・メニュー操作・エラーの有無を確認 | ✅ |
| `npm run test:content` | 実際の `content/` をビルドし、`sitemap.xml` の全ページが開けてエラーが出ないか確認 | ✅ |
| `npm run test:visual` | 固定サイトのスクリーンショットを基準画像と比較 | ❌（ローカルのみ） |
| `npm run test:visual:update` | 基準画像を撮り直す | ❌ |
| `npm run report` | 直近の結果を HTML レポートで開く | — |

テスト中は Quartz のサーバーを自動で起動・終了する（固定サイト: 8099、content: 8098）。
結果・失敗時のスクリーンショット・トレースは `.output/` に出力される（git 管理外）。

## 固定サイト（fixtures）

`fixtures/content/` は**テスト専用の小さな Vault**。本物の記事とは独立しているので、
記事を追加・変更してもテストの結果は変わらない。
見た目を確認したい記法（埋め込み、数式など）が増えたら、ここにページを足す。

## 見た目の比較（visual）について

- 見た目を**意図的に**変えたら `npm run test:visual:update` で基準画像を撮り直し、差分を目で確認してからコミットする。
- 基準画像はフォントや OS で微妙に変わるため、**撮ったのと同じマシンで比較する**前提。CI では動かさない。
- 許容差はピクセル数で厳しめにしてある（アイコン 1 個の消失も検出できるように）。

## ファイル構成

```
tests/e2e/
├── playwright.config.ts     # プロジェクト（desktop / mobile / visual / content）とサーバー起動
├── fixtures/content/        # テスト用の固定 Vault
└── specs/
    ├── smoke.spec.ts        # 表示・リンク・エラー
    ├── navigation.spec.ts   # メニュー（PC はサイドバー、スマホはハンバーガー）
    ├── visual.spec.ts       # スクリーンショット比較
    ├── content.spec.ts      # 実記事の全ページ巡回
    └── helpers.ts           # コンソールエラー・404 の収集
```
