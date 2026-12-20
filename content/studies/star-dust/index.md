---
title: "星屑の夜空"
date: 2026-12-20T10:23:00+09:00
weight: 13
description: "帯の強さという 1 つの値を、地の色と星の密度の両方に使う"
---

{{< p5container "works/star-dust/" >}}

## 何を見せる作品か

斜めに流れる星の帯。`band(x, y)` が帯の強さ（0〜1）を返し、地の色はこの値で紺から青へ寄り、星はこの値に比例した確率で残る。同じ値を使うから、明るい所に星が集まる。

## 読む順

1. `band()` — 斜めの線からの距離を fbm で崩し、釣鐘形に落とす
2. `skyColor()` — 紺 → 青 → 薄紫。雲の暗い筋と粒子を足す
3. `drawStars()` — 位置を振って、`band` より大きい乱数が出たら捨てる

## キー操作

| キー | 動き |
|---|---|
| b | 帯だけ / 地の色 / 星まで |
| ↑ ↓ | 星の数 |
| r | 乱数の種を変える |
| h | 表示を隠す |

## 罠

- 星は 2 種類に分ける。細かい青白を大量に、大きめの黄をその 1 割ほど。1 種類だと砂に見える
- 大きさは `random() ** 3` のように小さい方へ寄せる。一様だと水玉になる

## 参考にした手法

- **星の撒き方**: 候補をでたらめに出し、密度に応じて捨てる[棄却サンプリング](https://en.wikipedia.org/wiki/Rejection_sampling)
- **帯と雲の形**: fbm。Inigo Quilez の [fBm の記事](https://iquilezles.org/articles/fbm/)
- **勾配ノイズ**: Ken Perlin の [Improved Noise](https://cs.nyu.edu/~perlin/noise/)（2002 年）

{{< code-external "works/star-dust/script.js" "js" >}}
