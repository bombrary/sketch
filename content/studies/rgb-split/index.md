---
title: "RGB ずれ（tint 版と multiply 版）"
date: 2026-12-13T10:15:00+09:00
weight: 6
description: "赤を右、青を左にずらして足し合わせる色ずれ。tint 版と multiply 版を並べて処理時間を比べる"
---

{{< p5container "works/rgb-split/" >}}

## 何を見せる作品か

1 枚の絵を赤・緑・青の 3 成分に分け、赤を右、青を左にずらして足し合わせる「色ずれ」。同じ見た目を 2 つの方法で作り、1 フレームの処理時間を比べる。

- **tint 版**: `tint(255, 0, 0)` して `image()`。p5 の機能に任せる
- **multiply 版**: 作業バッファに `image(frame)` → `blendMode(MULTIPLY)` で真っ赤な `rect` を重ねると R だけ残る。それを本番に `blendMode(ADD)` で 3 回描く

## 思い込みと計測

最初は「2D の `tint()` は JS の画素ループで、全画面だと数 fps に落ちる」と思い込んで multiply 版を書いた。両方を並べて計測したら、p5 1.11.13 の `tint` は内部で luminosity → color → multiply → destination-in の canvas 合成でできていて（`p5.Renderer2D._getTintedImageCanvas`）、画素ループではなかった。

| 方式 | 1 フレーム（1024×768、30 枚平均、GPU 同期込み） |
|---|---|
| none | 0.36 ms |
| multiply | 0.79 ms |
| tint | 2.00 ms |

自前の `channel()` は合成 2 回で済むぶん 2.5 倍ほど軽いが、どちらも 30 fps（33 ms）には余裕がある。差が効くのは 4K や多重描画の時だけ。学びは「遅いと思ったら計測する」で、t キーで同じ計測が走る。

## 読む順

1. `channel()` — multiply で 1 成分だけ残す 6 行
2. `draw()` の `multiply` 分岐 — `ADD` で 3 回重ねる。ぴったり重なった所は R+G+B で元の色に戻り、ずれた縁だけ色が分かれる
3. `measure()` — `redraw()` を 30 回同期で回し、`getImageData` で GPU の完了を待ってから時間を取る

## キー操作

| キー | 動き |
|---|---|
| m | 方式を切り替える（none → tint → multiply） |
| ↑ ↓ | ずれ幅 |
| t | 3 方式の処理時間を計測して表示 |

## 組み合わせ

ずれ幅をバースト状態（slice-burst）で 1.5 px と 4〜14 px に切り替えると、普段は薄く、時々強く割れる。

## 罠

- 画面の fps 表示は `frameRate()` の移動平均。タブが裏に回ると rAF が間引かれて数字が落ちるので、速さの比較は t キーの同期計測で見る
- 古い p5（1.3 以前）の tint は本当に画素ループだった。バージョンを確かめずに昔の知識を当てはめると今回のように外す

{{< code-external "works/rgb-split/script.js" "js" >}}
