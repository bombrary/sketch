---
title: "しきい値処理 3 種"
date: 2026-12-13T10:11:00+09:00
weight: 2
description: "1 枚の輝度マップから二値化・3 段ポスター・等高線の 3 通りを作る。入口は bri(x, y) だけ"
---

{{< p5container "works/threshold/" >}}

## 何を見せる作品か

1 枚の輝度マップから、二値化（silhouette）・3 段ポスター（poster）・等高線（contour）の 3 通りの絵を作る。全モードが使う入口は `bri(x, y)`（その場所の輝度を 0〜255 で返す）だけ。

## 読む順

1. `bri()` — `comp.pixels` から R を読む。全部の土台
2. `silhouette()` — `b > t` なら白、でなければ黒。白の中に黒点、黒の中に白点を少し混ぜる
3. `poster()` — しきい値 2 つで 3 段。中を黄土、明るい所を白。黄土の判定だけ `shift` px 左の輝度を見て版ずれを作る
4. `contour()` — 画素は書き換えない。6 px おきの横線を、輝度ぶん上に持ち上げる

## キー操作

| キー | 動き |
|---|---|
| 1 2 3 | silhouette / poster / contour |
| ↑ ↓ | 主しきい値（contour では線の間隔） |
| ← → | 副パラメータ（silhouette: 点々の率、poster: 上側しきい値、contour: 振幅） |
| s | poster の黄土の横ずれ（0 / 3 / 8 px） |
| r | 静物の向きを変えて素材を作り直す |

## 組み合わせ

しきい値を 3 段ずらした 3 枚を作り、数コマずつ切り替えると静止画なのに像がちらつく（scene-cut）。

## 罠

- `g.pixels` を触る前に `g.loadPixels()`、書いたら `g.updatePixels()`。`pixelDensity(1)` にしていないと配列の幅が 2 倍になる
- 全画素ループは 1024×768 で 80 万回。毎フレームは無理なので、パラメータが変わった時だけ描き直す

{{< code-external "works/threshold/script.js" "js" >}}
