# 🎯 VibeCoding Habit Tracker

バイブコーディング習慣トラッカーは、あなたの目標をLLMで自動分解し、日々の記録と可視化で継続を支援するアプリケーションです。

## ✨ 主な機能

- **🤖 LLM目標分解**: 高レベルな目標を、マイルストーンと実行可能なタスクに自動分解
- **📝 日次記録**: 毎日の作業時間とメモを簡単に記録
- **📊 達成率可視化**: 進捗をチャートで一目で確認
- **🔒 データ分離**: Row-Level Securityでユーザーごとにデータを完全分離

## 🏗️ 技術スタック

| カテゴリ | 技術 |
|---------|------|
| フロントエンド | Next.js 14 (App Router), TypeScript, Tailwind CSS |
| バックエンド | Supabase (PostgreSQL, Auth, RLS) |
| LLM | OpenAI GPT-4o / Anthropic Claude (切替可能) |
| テスト | Vitest, Playwright |
| デプロイ | Vercel |

## 🚀 クイックスタート

### 前提条件

- Node.js 20以上
- Supabaseアカウント
- OpenAIまたはAnthropicのAPIキー

### 1. リポジトリクローン

```bash
git clone <repository-url>
cd habbit_app
```

### 2. 依存関係インストール

```bash
cd apps/web
npm install
```

### 3. Supabaseプロジェクト作成

1. [Supabase](https://supabase.com)でプロジェクト作成
2. SQL Editorで以下を実行:
   ```bash
   # スキーマ作成
   cat ../../packages/schema/schema.sql | pbcopy
   # RLSポリシー作成
   cat ../../packages/schema/rls.sql | pbcopy
   ```

### 4. 環境変数設定

`.env.local` を作成:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxx...
SUPABASE_SERVICE_ROLE_KEY=eyJxxx...

# LLM (いずれか必須)
OPENAI_API_KEY=sk-xxx
ANTHROPIC_API_KEY=sk-ant-xxx
DEFAULT_LLM_PROVIDER=openai  # or 'anthropic'

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 5. 開発サーバー起動

```bash
npm run dev
```

http://localhost:3000 を開く

## 📂 プロジェクト構成

```
habbit_app/
├── apps/web/                    # Next.jsアプリケーション
│   ├── src/
│   │   ├── app/                 # App Routerページ
│   │   ├── components/          # Reactコンポーネント
│   │   ├── lib/                 # ユーティリティ、LLM抽象化
│   │   └── types/               # 型定義 (Zod)
│   ├── tests/                   # 単体テスト
│   └── playwright.config.ts     # E2E設定
├── packages/schema/             # データベーススキーマ
│   ├── schema.sql               # テーブル定義
│   └── rls.sql                  # RLSポリシー
├── tests/
│   ├── e2e/                     # E2Eテスト (Playwright)
│   └── integration/             # 統合テスト (Vitest)
└── CLAUDE.md                    # 運用ガイド
```

## 🧪 テスト実行

```bash
# 型チェック
npm run type-check

# リント
npm run lint

# 単体テスト
npm run test:unit

# 統合テスト (Supabase必須)
npm run test:integration

# E2Eテスト
npm run test:e2e

# E2E UIモード
npm run test:e2e:ui
```

## 📊 使い方

### 1. サインアップ/ログイン

1. `/sign-up` でアカウント作成
2. メール確認後ログイン

### 2. 目標作成

1. ダッシュボードで「新しい目標」をクリック
2. タイトル、説明、目標日を入力
3. 週次時間予算を設定（例: 10時間/週）

### 3. LLMで自動分解

1. 「LLMで分解」ボタンをクリック
2. 数秒で3-5個のマイルストーンと10-20個のタスクが生成される

### 4. 日次記録

1. タスクを選択
2. 作業時間（分）を入力
3. オプションでメモと気分（1-5）を記録
4. 「記録」ボタンをクリック

### 5. 達成率確認

- ダッシュボードでチャート表示
- タスク完了率、週次進捗を可視化

## 🔐 セキュリティ

- **認証**: Supabase Auth (メール/パスワード)
- **認可**: Row-Level Security (RLS) で完全なテナント分離
- **検証**: すべてのAPI入力をZodでバリデーション

詳細: [CLAUDE.md - RLS設計](./CLAUDE.md#-row-level-security-rls-設計)

## ⚡ パフォーマンス

| 指標 | 目標値 | 現在値 |
|------|--------|--------|
| `/api/plan` P95 | <300ms | TBD |
| `/api/checkin` P95 | <300ms | TBD |
| LLM応答時間 | <5s | TBD |
| 初回ページ表示 | <2s | TBD |

メトリクス確認: アプリケーションログで `[METRICS]` を検索

## 🚀 デプロイ (Vercel)

1. Vercelプロジェクト作成
2. 環境変数を設定（`.env.local` と同じ）
3. `git push` で自動デプロイ

```bash
# 本番ビルドテスト
npm run build
npm run start
```

## 🛠 トラブルシューティング

### "Missing Supabase environment variables"

→ `.env.local` ファイルが存在し、必要な変数が設定されているか確認

### LLM分解が失敗する

→ APIキーが正しいか確認。LLMレスポンスをログで確認。

### テストが失敗する

→ Supabaseプロジェクトが起動しているか確認。URLとキーが正しいか確認。

詳細: [CLAUDE.md - トラブルシューティング](./CLAUDE.md#-トラブルシューティング)

## 📚 ドキュメント

- [CLAUDE.md](./CLAUDE.md) - RLS設計、LLMプロンプト、運用FAQ
- [CHANGELOG.md](./CHANGELOG.md) - 変更履歴

## 🤝 コントリビューション

1. フォーク
2. フィーチャーブランチ作成 (`git checkout -b feature/amazing-feature`)
3. コミット (`git commit -m 'Add amazing feature'`)
4. プッシュ (`git push origin feature/amazing-feature`)
5. プルリクエスト作成

## 📝 ライセンス

MIT

## 🙏 謝辞

- [Supabase](https://supabase.com) - バックエンドインフラ
- [OpenAI](https://openai.com) / [Anthropic](https://anthropic.com) - LLM API
- [Vercel](https://vercel.com) - ホスティング
