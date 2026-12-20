---
title: "マーブリング"
date: 2026-12-20T10:21:00+09:00
weight: 11
description: "流れの地、滴、ひずみ、縁とひび。4 段を順に重ねてマーブル紙の模様を作る"
---

{{< p5container "works/marbling/" >}}

## 何を見せる作品か

マーブル紙の模様を 4 段に分けた。1〜4 のキーで、その段までの絵に戻せる。

| 段 | すること |
|---|---|
| 1 地 | fbm の座標を fbm でずらし（domain warping）、値を色の帯に写す |
| 2 滴 | 滴の押しのけ（ink-drops）で、藍・柿・生成りの島を置く |
| 3 ひずみ | 読む座標を先にノイズでずらす。真円が崩れ、縁がちぎれる |
| 4 縁とひび | 柿に暗い縁とひび、藍に白い抜けを足す |

## 読む順

1. `marble()` — 4 段の順番。ひずみは最後に見えるが、計算では最初にかける
2. `flow()` — ずらし量 3.2 が渦の強さ。`sin` の項が細い縞を足す
3. `RAMP` — 色の帯。隣り合う色を急に変えると、インクの境目らしくなる
4. `makeDrops()` — 落とす順番。先の滴ほど後の滴に押されて三日月や筋になる

## キー操作

| キー | 動き |
|---|---|
| 1 2 3 4 | 段 |
| r | 乱数の種を変える |
| h | 表示を隠す |

## 速さ

滴は約 150 個。160 個で測ったところ、全画素で全部を巻き戻すと、滴の段だけで 1 画素あたり約 2.4 µs かかった。遠くの小さい滴は押す量が 0.05 px に満たないので飛ばすと、約 1.0 µs になった（M 系 Mac のヘッドレス Chrome で、1 回の焼き込みを計測）。

## 罠

- 滴は単色で塗りきる。滴の中までなめらかに色を変えると、とたんに絵の具ではなくグラデーションに見える
- 滴を先にひずませるのではなく、読む座標をひずませる。こうすると地と滴が一緒に歪む

## 参考にした手法

- **滴の押しのけ**: Aubrey Jaffer の [Dropping Paint](https://people.csail.mit.edu/jaffer/Marbling/Dropping-Paint)
- **座標のずらし**: Inigo Quilez の [domain warping の記事](https://iquilezles.org/articles/warp/)
- **fbm**: 細かさの違うノイズを足し合わせる定番の手法。Inigo Quilez の [fBm の記事](https://iquilezles.org/articles/fbm/)
- **勾配ノイズ**: Ken Perlin の [Improved Noise](https://cs.nyu.edu/~perlin/noise/)（2002 年）。`perlin()` の補間の 5 次式はこれと同じ

色の並べ方と、縁やひびの付け方は、特定の手法によらず見た目で決めた。

{{< code-external "works/marbling/script.js" "js" >}}
