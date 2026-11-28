import { existsSync, readFileSync } from "fs"
import { dirname, extname, join, resolve } from "path"
import type { SocialImageOptions } from "../../util/og"

/**
 * OGP 画像のレイアウト（自作）。
 *
 * - 背景: サイト共通のターミナル風の画像（overrides/og/terminal-bg.jpg）
 * - 右: 記事の frontmatter に `ogPhoto:` があれば、その画像をポラロイド風に少し傾けて重ねる
 *   （パスは記事の .md ファイルからの相対パス。例: `ogPhoto: images/foo.jpg`）
 *   ※ `cover` / `image` は Quartz が socialImage（OGP 画像を丸ごと差し替える）の別名として予約しているので使わない
 * - 左下: タグのラベル・タイトル・サイト名・日付
 *
 * Quartz の CustomOgImages({ imageStructure }) に渡して使う。
 * satori は JSX でなくても { type, props } のオブジェクトを描けるので、.ts のまま書いている。
 */

type Style = Record<string, string | number>
type Node = { type: string; props: { style?: Style; src?: string; children?: unknown } }

const h = (type: string, style: Style = {}, ...children: unknown[]): Node => ({
  type,
  props: {
    style: { display: "flex", ...style },
    children: children.flat().filter((c) => c !== null && c !== undefined && c !== false),
  },
})
const img = (src: string, style: Style): Node => ({ type: "img", props: { src, style } })

const MIME: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png" }
const toDataUrl = (file: string) =>
  `data:${MIME[extname(file).toLowerCase()] ?? "image/png"};base64,${readFileSync(file).toString("base64")}`

// ビルドはリポジトリ直下で動く（GitHub Actions も docker compose も同じ）
const BACKGROUND = join(process.cwd(), "overrides", "og", "terminal-bg.jpg")
let backgroundCache: string | undefined
const background = () => {
  if (backgroundCache === undefined) backgroundCache = existsSync(BACKGROUND) ? toDataUrl(BACKGROUND) : ""
  return backgroundCache
}

const coverOf = (filePath: string | undefined, cover: unknown): string | undefined => {
  if (typeof cover !== "string" || cover === "" || !filePath) return undefined
  const file = resolve(dirname(filePath), cover)
  if (!existsSync(file)) {
    console.warn(`\n⚠ og image: ogPhoto の画像が見つかりません: ${cover} (${filePath})`)
    return undefined
  }
  return toDataUrl(file)
}

// 「（」の前で改行する（例: 魔法使いの夜 / （劇場版）感想）
const titleLines = (title: string) => {
  const i = title.indexOf("（")
  return i > 0 ? [title.slice(0, i), title.slice(i)] : [title]
}

const dateOf = (value: unknown): string | undefined => {
  if (value instanceof Date && !isNaN(value.getTime())) return value.toISOString().slice(0, 10)
  if (typeof value === "string" && value !== "") return value.slice(0, 10)
  return undefined
}

export const terminalPolaroidImage: SocialImageOptions["imageStructure"] = ({
  cfg,
  title,
  fileData,
  iconBase64,
}) => {
  const fm = (fileData.frontmatter ?? {}) as Record<string, unknown>
  const tags = Array.isArray(fm.tags) ? (fm.tags as unknown[]).map(String) : []
  const label = tags[0]?.toUpperCase()
  const date = dateOf(fm.date)
  const cover = coverOf(fileData.filePath, fm.ogPhoto)
  const bg = background()
  const font = cfg.theme.typography.header
  const fontFamily = typeof font === "string" ? font : font.name

  // 写真があるときは左側だけ、ないときは横いっぱいを使う
  const textWidth = cover ? 640 : 1072
  const lines = titleLines(title)
  const longest = Math.max(...lines.map((l) => l.length))
  const fontSize = cover ? (longest > 12 ? 48 : 58) : longest > 20 ? 52 : 64

  const node = h(
    "div",
    { width: 1200, height: 630, position: "relative", fontFamily, background: "#050a06" },
    bg ? img(bg, { position: "absolute", left: 0, top: 0, width: 1200, height: 630 }) : null,
    // 下を暗くして、タイトルを読みやすくする
    h("div", {
      position: "absolute",
      left: 0,
      bottom: 0,
      width: 1200,
      height: 300,
      background: "linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,0.85))",
    }),
    cover
      ? h(
          "div",
          {
            position: "absolute",
            left: 740,
            top: 70,
            width: 400,
            height: 440,
            background: "#fafafa",
            padding: "18px 18px 70px 18px",
            transform: "rotate(5deg)",
            boxShadow: "0 20px 50px rgba(0,0,0,0.6)",
          },
          img(cover, { width: 364, height: 352, objectFit: "cover" }),
        )
      : null,
    h(
      "div",
      { position: "absolute", left: 64, width: textWidth, bottom: 110, flexDirection: "column", gap: 16 },
      label
        ? h(
            "div",
            {
              background: "#ffd54a",
              color: "#222222",
              fontSize: 22,
              fontWeight: 700,
              padding: "4px 14px",
              borderRadius: 8,
              alignSelf: "flex-start",
            },
            label,
          )
        : null,
      h(
        "div",
        {
          flexDirection: "column",
          fontSize,
          fontWeight: 700,
          color: "#ffffff",
          lineHeight: 1.25,
          textShadow: "0 2px 12px rgba(0,0,0,0.8)",
        },
        ...lines.map((l) => h("div", {}, l)),
      ),
    ),
    h(
      "div",
      {
        position: "absolute",
        left: 64,
        width: textWidth,
        bottom: 40,
        justifyContent: "space-between",
        alignItems: "center",
      },
      h(
        "div",
        { alignItems: "center", gap: 14 },
        iconBase64 ? img(iconBase64, { width: 40, height: 40, borderRadius: 999, background: "#ffffff" }) : null,
        h("div", { fontSize: 26, color: "#eeeeee", fontWeight: 700 }, cfg.pageTitle),
      ),
      date ? h("div", { fontSize: 24, color: "#dddddd" }, date) : null,
    ),
  )
  // satori は { type, props } のオブジェクトをそのまま描けるが、型は JSX 要素を求めるのでキャストする
  return node as unknown as ReturnType<SocialImageOptions["imageStructure"]>
}
