# AI-DEV-PLAYGROUND

AI開発ツール・エージェントの能力を、同じ小さなブラウザゲームを使って反復評価するための実験場です。

## 目的
- ChatGPTと接続ツールによる企画・設計・実装・検証の流れを評価する
- Context7による一次ドキュメント参照の有効性を確認する
- Superpowersの設計・テスト・デバッグ手法を試す
- Figmaで設計したUIをWeb実装へ反映し、再現性を確認する
- スマートフォン（Android / Chrome）だけでも確認・運用しやすい構成を維持する

## 現在の実験
**Experiment 001 — Signal Garden**

短時間で遊べる、タップ操作対応の2Dブラウザゲーム。外部ライブラリ・サーバー・ビルド工程なしで動作します。

## ディレクトリ
- `src/` — ゲーム本体
- `tests/` — Node.js標準テスト
- `docs/` — 実験計画・評価記録
- `design/` — Figma設計との連携資料
- `.github/workflows/` — 自動テスト

## ローカル実行
ES Modulesを使用しているため、`file://` で直接開くのではなくHTTP経由で実行してください。PCではリポジトリのルートで `python -m http.server 8000` を実行し、ブラウザで `http://localhost:8000` を開きます。スマートフォンではGitHub Pagesでの公開が便利です。Pagesを有効にする手順は下記を参照してください。自動テストは Node.js 22 以降で `npm test` を実行します。

## GitHub Pages
1. GitHubのリポジトリ設定を開く
2. **Pages** を選択
3. Build and deployment の Source を **GitHub Actions** にする
4. Actions から `Deploy to GitHub Pages` を選び、`Run workflow` を実行します。成功すると公開されます

## 安全ルール
- APIキー、アクセストークン、個人情報をコミットしない
- 既存プロジェクト（AI_WORLD / games）を変更しない
- 大きな変更は小さく分割し、テスト結果と差分を確認する
- 実行していないテストを「成功」と報告しない

詳細は [AI_AGENT_GUIDE.md](AI_AGENT_GUIDE.md) を参照してください。

## Experiment 003 — Blink Lab

A separate Canvas-based prototype is available at [`/blink-lab/`](./blink-lab/). It loads a See-through ZIP locally, composites selected layers, and tests manual/automatic blink states. See [blink-lab/README.md](./blink-lab/README.md) for usage and known limitations.


## Image upload workflow

The reusable ChatGPT-to-GitHub WebP transfer procedure is documented in [docs/IMAGE_UPLOAD_WORKFLOW.md](docs/IMAGE_UPLOAD_WORKFLOW.md). It covers temporary Base64 chunk staging, Git blob SHA verification, safe branch updates, and post-commit checks.

For local inspection and CI validation:

```sh
node scripts/inspect-webp.mjs path/to/image.webp
npm test
npm run validate:images
```

The historical `assets/chatgpt-upload-tests/` fixtures are excluded from production asset validation; they remain intact for transfer regression testing.
