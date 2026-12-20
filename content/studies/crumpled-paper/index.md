---
title: "くしゃくしゃの紙"
date: 2026-12-20T10:24:00+09:00
weight: 14
description: "座標を何度も折り返すと、平らな面と鋭い折り目ができる。高さの差を明暗にして紙のしわにする"
---

{{< p5container "works/crumpled-paper/" >}}

## 何を見せる作品か

くしゃくしゃにしてから開いた紙。実際に紙を折る手順を、そのまま座標でやる。

1. 折り線を 1 本引き、向こう側の点を線対称の位置へ折り返す
2. これを繰り返す。折り線は「いま紙がある場所」を必ず通るように選ぶ
3. 折りたたんだ座標を一方向の坂に乗せる。開いて見ると、平らな面が折り目でつながった高さになる
4. 隣との高さの差を、左上からの光の明暗にする

粗い折り、中くらいの折り、細かい折りの 3 枚分を足している。

## 読む順

1. `foldPoint()` — 折り返し。この study の本題
2. `makeSheet()` — 折り線の選び方
3. `paperLight()` — 高さの差から明暗へ

## キー操作

| キー | 動き |
|---|---|
| v | 高さ / 陰影 / 色に乗せる |
| ← → | 折り目の数 |
| r | 乱数の種を変える |
| h | 表示を隠す |

## 罠

- 最初は `abs(noise)` の谷を折り目にした。線が丸く閉じて、紙ではなく液体に見えた。紙らしさは「面が平ら」なことから来る
- 折り線をでたらめに引くと、畳んだ紙に当たらない線が増えて、折り目が増えなくなる

## 参考にした手法

- **座標の折り返し**: 「平面の反対側にある点を鏡映しにする」操作は、フラクタルの描画で知られる。Syntopia の [Folding Space II: Kaleidoscopic Fractals](https://blog.hvidtfeldts.net/index.php/2010/06/folding-space-ii-kaleidoscopic-fractals/) に説明がある
- **高さから明暗へ**: James Blinn が 1978 年に発表した[バンプマッピング](https://en.wikipedia.org/wiki/Bump_mapping)と同じ考え方
- **全体のゆがみ**: Ken Perlin の [Improved Noise](https://cs.nyu.edu/~perlin/noise/)（2002 年）と fbm

折り返しを紙のしわに使うところは、特定のお手本によらず、「紙を折って開く」動作から組み立てた。

{{< code-external "works/crumpled-paper/script.js" "js" >}}
