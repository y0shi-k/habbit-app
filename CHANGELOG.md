# Changelog

All notable changes to VibeCoding Habit Tracker will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2025-10-05

### 🎉 初回リリース

VibeCoding習慣トラッカーのMVP版をリリースしました。

### ✨ 追加機能

#### 認証システム
- メール/パスワードによるユーザー登録・ログイン機能
- Supabase Authによるセッション管理
- Row-Level Security (RLS) による完全なテナント分離

#### 目標管理
- 目標の作成・表示機能
- 目標タイトル、説明、目標日の設定
- 目標ステータス管理（進行中/完了/一時停止）

#### LLM目標分解
- **OpenAI GPT-4o** および **Anthropic Claude 3.5 Sonnet** 対応
- 目標を自動的にマイルストーンとタスクに分解
- 週次学習時間予算に基づいた最適化
- プロバイダー切り替え可能な抽象化レイヤー

#### タスク管理
- マイルストーンごとのタスク整理
- タスクの見積時間設定
- 繰り返しタスク（毎日/毎週）対応
- 進捗率の自動計算

#### 日次記録（チェックイン）
- 作業時間の記録（分単位）
- メモ機能
- 気分記録（5段階）
- タスクの完了カウント自動更新

#### ダッシュボード
- 全目標の一覧表示
- 目標ごとの詳細ページ
- 累計時間の表示
- 最近の記録履歴表示

### 🏗️ 技術スタック

#### フロントエンド
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- shadcn/ui コンポーネント
- React Hook Form + Zod バリデーション

#### バックエンド
- Supabase (PostgreSQL + Auth + RLS)
- Next.js API Routes
- OpenAI SDK
- Anthropic SDK

#### 開発・テスト
- Vitest (単体テスト)
- Playwright (E2Eテスト)
- TypeScript strict mode
- ESLint

### 📊 データベーススキーマ

6つのテーブル構成：
- `goals` - ユーザーの目標
- `plans` - LLM分解結果
- `milestones` - 中期マイルストーン
- `tasks` - 実行タスク
- `checkins` - 日次記録

すべてのテーブルでRLSポリシー適用済み。

### 🔒 セキュリティ

- Row-Level Security (RLS) による完全なデータ分離
- すべてのAPI入力をZodでバリデーション
- Supabase Auth による認証
- 環境変数による機密情報管理

### ⚡ パフォーマンス

- APIエンドポイントのメトリクス記録機能
- P95レイテンシ計測
- エラーレート監視
- データベースインデックス最適化

### 📝 ドキュメント

- `README.md` - クイックスタートガイド
- `CLAUDE.md` - 運用ガイド、RLS設計、LLMプロンプト設計
- 環境変数テンプレート (`.env.example`)

### 🧪 テスト

- LLMプロバイダーの単体テスト（9テスト、全て通過）
- TypeScript型チェック完全通過
- Playwright E2E設定完了

### 📦 API エンドポイント

- `POST /api/goals` - 目標作成
- `GET /api/goals` - 目標一覧取得
- `POST /api/plan` - LLM目標分解
- `POST /api/checkin` - 日次記録作成
- `GET /api/checkin` - 記録履歴取得

### 🎨 UIコンポーネント

- 認証ページ（サインイン/サインアップ）
- ダッシュボード
- 目標作成フォーム
- 目標詳細ページ
- チェックインダイアログ
- タスクリスト表示

### 🚀 デプロイ

- Vercel対応
- Supabaseホスティング対応
- 環境変数による設定管理

---

## [Unreleased]

### 今後の予定

- [ ] 達成率チャート可視化
- [ ] 週次/月次レポート
- [ ] モチベーショングラフ
- [ ] カレンダー統合
- [ ] モバイルアプリ対応
- [ ] ソーシャル機能
- [ ] AI コーチング機能

---

## リリース日付

- **0.1.0** - 2025-10-05 (初回リリース)

---

## 貢献者

- Claude Code (AI Assistant)

## ライセンス

MIT License
