# SETUP — Quartz サイトの初回構築手順

このリポジトリを一から動かすまでの完全な手順。記事の実体はこのリポジトリの `content/` にあり、作業ブランチで書いて PR で `main` にマージすると公開される。

## 前提

利用方法は2通り。

### Docker 版（推奨）

- Docker
- Docker Compose v2 以上
- GitHub アカウント
- 公開用リポジトリの作成権限

これだけ。Node などはコンテナ側に内蔵されているので、ホストには不要。

### ネイティブ版

- Node.js **22 LTS 以上**（Quartz v4 が要求）
- npm（Node に同梱）
- git
- bash 4 以上（macOS 標準の bash 3 は `read -r -p` などで動くが、bash 5 以上推奨）
- GitHub アカウント
- 公開用リポジトリの作成権限

Node.js が無い場合の例（nvm 使用）:

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
# シェル再起動後
nvm install 22
nvm use 22
node --version  # v22.x
```

## Docker での起動（最短ルート）

ネイティブ版で進める場合は次節「ステップ1」へ飛ばす。

### D-1. リポジトリ取得

```bash
git clone <this-repo>.git my-notes
cd my-notes
```

### D-2. `.env` の作成（任意）

`.env` が無くても動く。ポートや UID/GID を変えたいときだけ作る。

```bash
cp .env.example .env
$EDITOR .env
```

```bash
# Linux で root 所有ファイル生成を防ぐ
USER_ID=1000
GROUP_ID=1000
```

### D-3. プレビュー起動

```bash
docker compose up preview
# ブラウザで http://localhost:8080
```

初回は Quartz の取得・依存インストールで 1〜2 分かかる。2回目以降は `node_modules/` `quartz/` がホスト側のディレクトリに残るので速い。

`preview` は `content/` を監視しているので、記事を保存すればリビルドされブラウザが自動リロードされる。

ホスト側の 8080 が他のアプリに使われている場合は `.env` で変更する。

```env
PREVIEW_PORT=8090
QUARTZ_BASE_URL=localhost:8090
```

### D-4. 公開ビルド（任意）

CI と同じ手順を手元で再現する:

```bash
docker compose run --rm \
    -e QUARTZ_BASE_URL=YOUR_USER.github.io/YOUR_REPO \
    build
# public/ に静的サイトが生成される
```

### D-5. コンテナ内で個別作業

```bash
docker compose run --rm shell
# コンテナ内 bash で git や任意のコマンドを実行
```

GitHub への push と Pages 設定はネイティブ版と同じ（次節 ステップ6 以降を参照）。

---

以下、ネイティブ版で進める場合の詳細手順。

## ステップ1: Quartz を取得・初期化

`bootstrap.sh` が:

1. 公式 Quartz リポジトリを `git clone` でこのディレクトリに展開
2. `overrides/` の設定ファイルで Quartz 標準設定を上書き
3. `.github/workflows/deploy.yml` を配置
4. clone 元の `.git` を削除

```bash
./bootstrap.sh
```

実行後の構造:

```
my-notes/
├── README.md
├── bootstrap.sh
├── .publish.config         ← サイト設定（任意・git 管理外）
├── .publish.config.example
├── content/                ← 記事の実体
├── overrides/              ← 自分の設定の保管庫
├── quartz/                 ← Quartz本体（bootstrap で展開）
├── quartz.config.ts        ← overrides から上書き済み
├── quartz.layout.ts        ← overrides から上書き済み
├── package.json
├── tsconfig.json
├── .github/workflows/deploy.yml
└── .gitignore
```

## ステップ2: サイト設定の調整（任意）

`quartz.config.ts` には個人情報を書かない設計。ローカルでサイトタイトルや baseUrl を変えたいときは `.publish.config` を作る。

```bash
cp .publish.config.example .publish.config
```

```yaml
# .publish.config の該当行のコメントを外して値を入れる
page_title: "My Notes"
base_url: YOUR_USER.github.io/YOUR_REPO
```

`base_url` は GitHub Pages の URL から `https://` を取り末尾スラッシュ無しの形:

| GitHub Pages の URL | base_url の値 |
|---|---|
| `https://YOUR_USER.github.io/YOUR_REPO/` | `YOUR_USER.github.io/YOUR_REPO` |
| `https://notes.example.com/` | `notes.example.com` |

> **CI では設定不要**: GitHub Actions で走るビルドは `${{ github.repository_owner }}.github.io/${{ github.event.repository.name }}` から自動派生する。`.publish.config` の `base_url` はあくまでローカルプレビュー用。
>
> CI のページタイトルを変えたい場合は、GitHub の Settings → Secrets and variables → Actions → **Variables** で `QUARTZ_PAGE_TITLE` を設定する（未設定時はリポジトリ名）。

### 一時的に上書きしたい場合

環境変数で上書き可能。`.publish.config` の値より優先される。

```bash
QUARTZ_BASE_URL=preview.example.com npx quartz build
```

## ステップ3: 依存パッケージをインストール

```bash
npm install
```

## ステップ4: ローカルプレビュー

```bash
npx quartz build --serve
```

`http://localhost:8080` で確認。`content/` を監視しているので、記事を保存すると自動でリロードされる。レイアウトを変えたいときは `overrides/quartz.layout.ts` を編集して `./bootstrap.sh` を再実行する。

## ステップ5: GitHub リポジトリを作成

GitHub にログインして新規リポジトリを作る:

- 名前: `notes` など好きなもの（`baseUrl` と一致させる）
- Public（GitHub Pages 無料枠は public のみ。Pro なら private 可）
- README/`.gitignore`/ライセンスの自動追加は **しない**（手元と衝突するため）

## ステップ6: 初回 push

```bash
git init
git add .
git commit -m "initial commit: quartz site"
git branch -M main
git remote add origin git@github.com:USERNAME/REPO_NAME.git
git push -u origin main
```

## ステップ7: GitHub Pages の設定

リポジトリページで:

1. **Settings** → **Pages**
2. **Source** を **GitHub Actions** に変更
3. Actions タブで build/deploy 成功を確認
4. **Settings → Pages** に戻ると公開 URL が表示される

数分以内にサイトが立ち上がる。

## 日々の運用ループ

```bash
# 1. main から記事用のブランチ（ワークツリー）を作る
git fetch origin
git worktree add -b my-article ../my-article origin/main
cd ../my-article

# 2. プレビューを起動したまま content/ に記事を書く
docker compose up preview
#    書きかけのあいだはファイル名を _ で始めておく（_foo.md は公開されない）

# 3. 公開してよくなったら _ を外してコミットし、PR を出す
git add content
git commit -m "add: 記事タイトル"
git push -u origin my-article
gh pr create

# 4. PR を main にマージすると GitHub Actions が走り、1〜3 分で公開される
```

## トラブルシューティング

### `npx quartz build` でエラー

- Node 22 LTS 以上か確認
- `rm -rf node_modules package-lock.json && npm install`

### CI が失敗する

- リポジトリ Settings → Pages → Source が "GitHub Actions" になっているか
- workflow ファイルパス: `.github/workflows/deploy.yml`
- Actions タブのログでエラー内容を確認

### サイトが 404

- `baseUrl` の値とリポジトリ名が一致しているか
- Pages のデプロイ完了から 1〜2 分待つ

### 記事が公開されない

- ファイル名が `_` で始まっていないか（下書き扱いになる）
- `private/` や `templates/` の下に置いていないか
- PR が `main` にマージされているか（作業ブランチへの push ではデプロイされない）

### 画像が表示されない

- 画像が `content/` 配下にあるか
- ノート内の `![[...]]` パスが `content/` 内で解決可能か

### 日本語ファイル名の URL がエンコードされて醜い

- `content/` 配下のファイル名を英数字に変える
- 例: `Unity農業ゲーム制作ガイド.md` → `unity-farming-game-guide.md`

## 参考

- Quartz v4 公式: https://quartz.jzhao.xyz/
- GitHub Actions Pages: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- Node.js 22 LTS: https://nodejs.org/
