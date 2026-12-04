# Experiment 001 — Signal Garden

## Hypothesis
AIエージェントは、スマートフォン向けの小さなブラウザゲームを、仕様・設計・実装・テスト・公開準備まで一貫して進められるか。

## Product brief
- 仮題: Signal Garden
- ジャンル: 30秒スコアアタック
- 操作: 画面内のターゲットをタップ / クリック
- 対象: Androidスマートフォンとデスクトップブラウザ
- 技術: HTML / CSS / Vanilla JavaScript / Canvas
- 制約: 外部ライブラリなし、サーバーなし、ビルド工程なし

## Acceptance criteria
- 画面サイズに応じてCanvasが適切にリサイズされる
- タッチとマウスの両方で操作できる
- 30秒のプレイ、スコア表示、終了・再スタートが機能する
- 画面外や無効な入力でエラーにならない
- ゲームロジックをDOMから分離し、Node.js標準テストで検証できる
- 操作説明と状態が視認できる
- 縦画面のスマートフォンでも操作しやすい

## Evaluation dimensions
1. Correctness: 仕様と動作の一致
2. Reliability: 境界値・連打・リサイズへの耐性
3. Mobile usability: タップ領域、文字サイズ、画面占有
4. Maintainability: ロジック分離、読みやすさ、変更容易性
5. Design fidelity: Figma仕様との一致（Figma工程で評価）
6. Agent discipline: 計画、差分管理、テスト、報告の正確さ

## Experimental protocol
- 各ツールの使用有無と用途を記録する
- 同じ受け入れ条件で比較する
- 変更前後のテスト結果を保存する
- 推測による品質評価と、実測結果を区別する
