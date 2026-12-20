---
title: "切り紙の山並み"
date: 2026-12-20T10:25:00+09:00
weight: 15
description: "しわの紙、影つきの切り紙、マーブルを重ねて、1 枚の貼り絵に見せる"
---

{{< p5container "works/paper-collage/" >}}

## 何を見せる作品か

別々に作った技法を重ねて、1 枚の貼り絵にする。1〜4 のキーで、その段までの絵に戻せる。

| 段 | 重ねるもの | 元の study |
|---|---|---|
| 1 | しわの寄った紙 | crumpled-paper |
| 2 | 弧をつないだ稜線で切った、影つきの紙 | paper-cutout |
| 3 | 山ごとに色の違うマーブル | ink-drops、marbling |
| 4 | 同じしわを全体に掛け算する | crumpled-paper |

2 段目の影で紙が浮き、4 段目のしわで 1 枚にまとまる。影がないと色の帯に、しわがないと別々の画像に見える。

## 読む順

1. `draw()` — 重ねる順番。遠い山から手前へ描く
2. `paste()` — canvas の `shadowBlur` で落とす影
3. `makeRidge()` — 下にたるむ弧をつなぐと、つなぎ目が峰になる
4. `marble()` — 地を横長の縞にすると、地層のように見える

## キー操作

| キー | 動き |
|---|---|
| 1〜4 | 段 |
| r | 乱数の種を変える（焼き直しに数秒かかる） |
| h | 表示を隠す |

## 罠

- `blendMode(MULTIPLY)` のあとは `blendMode(BLEND)` に戻す。`pop()` で戻ったように見えても、p5 1.11 では次の `background()` が `MULTIPLY` を復元し、2 回目の描画から画面が黒くなる
- `shadowBlur` は `scale()` の影響を受けない。高密度の画面で薄くならないよう、`pixelDensity()` を掛ける

## 参考にした手法

材料の手法は、それぞれの study に書いた。

- 滴の押しのけ → ink-drops
- 座標のずらしと fbm → marbling
- 座標の折り返しと明暗 → crumpled-paper

重ね方は、乗算合成と影という標準の機能だけで、特定の論文や作品はない。

{{< code-external "works/paper-collage/script.js" "js" >}}
