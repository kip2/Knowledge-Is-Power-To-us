# Knowledge Is Power To us

技術記事・マンガ/ゲームの感想を書き溜めていく個人サイトです。

[アクセス](https://kip2.github.io/Knowledge-Is-Power-To-us/)

## このサイトの内容

ジャンルを絞らず、以下のような記事を不定期で書いていきます。

- **技術記事** — 開発・学習中に得た知見、調べたことのメモ
- **マンガの感想** — 読んだマンガの感想・レビュー
- **ゲームの感想** — プレイしたゲームの感想・レビュー

## 仕組み

記事は Markdown で書き、GitHub の PR でマージすると公開されるように構築しています。

- **記事の置き場**: このリポジトリの `content/`
- **書き方**: 記事ごとにブランチ（ワークツリー）を作って `content/` に書き、PR を出す
- **静的サイト生成**: [Quartz v4](https://quartz.jzhao.xyz/)
- **ホスティング**: GitHub Pages
- **デプロイ**: GitHub Actions（`main` ブランチへのマージをトリガー、1〜3 分で反映）

元にしたテンプレートリポジトリはこちら（テンプレートは Obsidian Vault の `publish/` を同期する方式で、このサイトはそこから変更しています）。

[サイト作成テンプレートリポジトリ](https://github.com/kip2/publish-site-template/tree/main)

## 使い方

### 記事を書く

1. `main` から記事用のブランチ（ワークツリー）を作る
2. `content/` の下に記事を書く。画像は記事と同じフォルダの `images/` に置く
3. 書きかけのあいだは、ファイル名を `_` で始めておく（`_foo.md` は公開されない）
4. 公開してよくなったら `_` を外してコミットし、PR を出す
5. PR を `main` にマージすると、GitHub Actions が走り 1〜3 分でサイトに反映される

日付は frontmatter に `created` / `modified` を書いておくと確実です。

### ローカルで確認する

```bash
docker compose up preview
# → http://localhost:8080
```

`content/` を監視しているので、**記事を保存すればブラウザが自動リロードされます。** 止めるときは `Ctrl+C`、コンテナを片付けるなら `docker compose down`。

ホスト側の 8080 が他のアプリに使われている場合は `.env` でポートを変更します。

```env
PREVIEW_PORT=8090
QUARTZ_BASE_URL=localhost:8090
```

公開時と同じ静的ビルドを手元で再現したい場合はこちら。`public/` に出力されます。

```bash
docker compose run --rm build
```

### 外部リンクを OGP カードにする

段落に外部 URL を**単独で**貼ると、リンク先の OGP を取得してカード表示になります。特別な記法は不要です。

```markdown
https://github.com/jackyzha0/quartz     ← カードになる

詳細は https://example.com を参照       ← ならない（文中）
[参考記事](https://example.com)          ← ならない（別テキスト指定）
```

Quartz v4 本体にこの機能は無いため、[overrides/plugins/linkCard.ts](overrides/plugins/linkCard.ts) で自作しています。ビルド時に OGP を取得し、`og-cache/` に URL ごとの JSON としてキャッシュします。2回目以降はネットワークアクセスが発生しません。

リンク先が落ちている・OGP を持たない場合は、警告を出したうえで**素のリンクのまま**出力されるのでビルドは失敗しません。取得し直したいときは `og-cache/` の該当ファイルを削除してください。

### 公開されないもの

`content/` に置いても、以下はプレビューにも公開物にも出ません（`overrides/quartz.config.ts` の `ignorePatterns`）。

| 対象 | 用途 |
|---|---|
| `_` で始まる `.md` | 下書き（`_foo.md` のままなら公開されない） |
| `README.md` | 説明書き |
| `.obsidian/`, `.trash/` | Obsidian の内部データ |
| `private/`, `templates/` | 非公開ノート・テンプレート |

### 見た目を変えたときのテスト

記事を書くだけなら不要です。レイアウトやスタイル（`overrides/`）を変えたときは、
[tests/e2e/](tests/e2e/README.md) の E2E テストで PC・スマホの表示やメニュー操作が壊れていないか確認できます。
`overrides/` などを変更した PR では GitHub Actions でも自動で実行されます。

```bash
cd tests/e2e && npm ci && npx playwright install chromium
npm test                 # PC 幅・スマホ幅の動作確認
npm run test:visual      # 見た目のスクリーンショット比較（ローカルのみ）
```

初回構築の手順は [documents/SETUP.md](documents/SETUP.md)、ディレクトリ構成は [documents/STRUCTURE.md](documents/STRUCTURE.md) を参照。

## License

このリポジトリには複数のライセンスが混在しているので注意してください。

| 対象 | ライセンス | ファイル |
|---|---|---|
| `content/` 配下のコンテンツ（記事本文・画像・図表など著作者本人が作成したもの） | **All Rights Reserved** © 2026 kip2 | [LICENSE](./LICENSE) |
| スクリプト・設定（`bootstrap.sh`, `overrides/` 等） | **MIT License** © 2026 kip2 | [LICENSE](./LICENSE) |
| Quartz 由来コード（`quartz/` 配下、ビルド時に取得） | **MIT License** © Jacky Zhao and contributors | [LICENSE-Quartz.txt](./LICENSE-Quartz.txt) |
| 第三者素材（スクショ・引用コード・埋め込み画像など） | 元の権利者に帰属（本サイトのライセンスは非適用） | — |

### コンテンツについての補足

- `content/` 配下の記事・画像・図表など、kip2 が作成したオリジナル著作物については **すべての権利を留保（All Rights Reserved）** しています。事前の書面による許諾なく、複製・転載・改変・再配布・商用利用・翻訳・派生作品の作成を禁じます。
- 著作権法上認められる範囲（出所明示・必要最小限・主従関係の明確化など）での **引用は可能** です。
- 記事内に含まれる第三者素材（ソフトのスクショ、他人のコード、引用文、出版社/権利者の画像など）は元の権利者の著作物のままで、本サイトのライセンスとは独立しています。各素材の利用条件は元のライセンスに従ってください。

詳細は [LICENSE](./LICENSE) を参照。
