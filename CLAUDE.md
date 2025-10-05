# VibeCoding Habit Tracker - Claude Code 運用ガイド

## 📚 プロジェクト概要

バイブコーディング習慣トラッカーは、目標をLLMで分解してタスク化し、日々の記録と可視化で継続を支援するシステムです。

### 技術スタック
- **フロントエンド**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **バックエンド**: Supabase (PostgreSQL + RLS + Auth)
- **LLM**: OpenAI/Anthropic (抽象化レイヤーで切替可能)
- **テスト**: Vitest (単体) + Playwright (E2E)

---

## 🔒 Row-Level Security (RLS) 設計

### RLSポリシーの方針

すべてのテーブルで **テナント分離** を実現：

1. **直接所有テーブル** (`goals`, `checkins`)
   - `auth.uid() = user_id` で所有者のみアクセス可能

2. **間接所有テーブル** (`plans`, `milestones`, `tasks`)
   - `goals` テーブルとの JOIN で所有者を判定
   - 例: `EXISTS (SELECT 1 FROM goals WHERE goals.id = tasks.goal_id AND goals.user_id = auth.uid())`

### RLS検証方法

```sql
-- テストユーザーA としてログイン
SET LOCAL jwt.claims.sub = 'user-a-uuid';

-- ユーザーAのデータのみ取得できることを確認
SELECT * FROM goals; -- ユーザーAの目標のみ
SELECT * FROM tasks; -- ユーザーAの目標に紐づくタスクのみ

-- ユーザーBのデータにアクセス不可
SELECT * FROM goals WHERE user_id = 'user-b-uuid'; -- 0件
```

### パフォーマンス最適化

- `goals.user_id` にインデックス作成済み
- `tasks.goal_id` にインデックス作成済み
- RLSポリシーのJOINは `EXISTS` サブクエリで効率化

---

## 🤖 LLM プロンプト設計

### プロンプト戦略

目標分解プロンプト (`lib/llm/prompts.ts`):

```typescript
const DECOMPOSE_PROMPT = `
あなたは目標分解アシスタントです。ユーザーの高レベル目標を以下に分解してください：

1. **マイルストーン**: 3-5個の中期チェックポイント（数週間〜数ヶ月）
2. **タスク**: 10-20個の実行可能アイテム（日次/週次粒度）

目標: {title}
説明: {description}
目標日: {targetDate}
週次時間予算: {weeklyHours}時間

JSON形式で返してください：
{
  "milestones": [
    {"title": "...", "order": 1, "dueDate": "YYYY-MM-DD"}
  ],
  "tasks": [
    {
      "title": "...",
      "milestoneIndex": 0,
      "estimateMin": 30,
      "frequency": "daily" | "weekly" | null
    }
  ]
}

ルール：
- マイルストーンは目標日に向けて均等配分
- タスク見積合計 ≈ weeklyHours * 60分
- 単発タスクと繰り返しタスクを含める
- 具体的で実行可能な内容にする
`;
```

### プロバイダー抽象化

```typescript
// LLMProvider インターフェース
interface LLMProvider {
  name: string;
  decompose(params: DecomposeParams): Promise<DecomposeResult>;
}

// 使用例
const provider = createLLMProvider('openai'); // or 'anthropic'
const result = await provider.decompose({
  goalTitle: 'Next.jsを習得する',
  weeklyHours: 10,
});
```

### プロンプトインジェクション対策

- ユーザー入力は `zod` でバリデーション
- `title` は200文字、`description` は1000文字に制限
- 将来: OpenAI Moderation API で有害コンテンツ検出

---

## 📊 監視・メトリクス

### メトリクス収集

`lib/metrics.ts` でリクエストごとに記録：

```typescript
// API ルートでの使用例
export async function POST(req: Request) {
  const start = Date.now();
  try {
    const result = await handler();
    metrics.recordRequest('/api/plan', Date.now() - start, 200);
    return NextResponse.json(result);
  } catch (error) {
    metrics.recordError('/api/plan', error.message);
    metrics.recordRequest('/api/plan', Date.now() - start, 500);
    throw error;
  }
}
```

### 監視項目

| メトリクス | 目標値 | 確認方法 |
|----------|--------|---------|
| `/api/plan` P95 | <300ms (DB操作のみ) | ログで `[METRICS] P95` を確認 |
| `/api/checkin` P95 | <300ms | 同上 |
| LLM API レスポンス | <5s | LLM呼び出し時間をログ出力 |
| エラー率 | <1% | `error_count` メトリクス |

### ログ形式

```
[METRICS] /api/plan 200 245ms 2025-10-05T13:59:00.000Z
[METRICS] P95 for /api/plan: 287ms
[METRICS] ERROR /api/checkin: Invalid goal_id 2025-10-05T14:00:00.000Z
```

---

## 🧪 テスト方針

### TDD フロー

1. **失敗テスト作成** → 2. **実装** → 3. **グリーン確認** → 4. **次へ**

### テスト構成

| テスト種別 | ツール | 対象 | 実行コマンド |
|----------|--------|------|------------|
| 単体テスト | Vitest | LLMプロバイダー、メトリクス | `npm run test:unit` |
| 統合テスト | Vitest + Supabase | API エンドポイント + RLS | `npm run test:integration` |
| E2Eテスト | Playwright | ユーザーフロー全体 | `npm run test:e2e` |

### 主要E2Eシナリオ

```typescript
// tests/e2e/goal-flow.spec.ts
test('目標作成 → LLM分解 → タスク表示 → 記録 → 達成率表示', async ({ page }) => {
  await page.goto('/sign-in');
  await page.fill('[name="email"]', 'test@example.com');
  await page.fill('[name="password"]', 'password123');
  await page.click('button[type="submit"]');

  await page.goto('/goals/new');
  await page.fill('[name="title"]', 'Next.jsを習得する');
  await page.fill('[name="weeklyHours"]', '10');
  await page.click('button:has-text("LLMで分解")');

  await expect(page.locator('text=マイルストーン')).toBeVisible();
  await expect(page.locator('[data-testid="task-item"]')).toHaveCount(10, { timeout: 10000 });

  // 日次記録
  await page.click('[data-testid="task-item"]:first-child');
  await page.fill('[name="minutes"]', '60');
  await page.click('button:has-text("記録")');

  // 達成率確認
  await page.goto('/dashboard');
  await expect(page.locator('text=達成率')).toBeVisible();
});
```

---

## 🚀 デプロイ・運用

### 環境変数

```bash
# .env.local (開発環境)
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxx...
SUPABASE_SERVICE_ROLE_KEY=eyJxxx...
OPENAI_API_KEY=sk-xxx
ANTHROPIC_API_KEY=sk-ant-xxx
DEFAULT_LLM_PROVIDER=openai
```

### デプロイ手順 (Vercel)

1. Supabaseプロジェクト作成
2. `packages/schema/schema.sql` 実行
3. `packages/schema/rls.sql` 実行
4. Vercelプロジェクト作成 & 環境変数設定
5. `git push` でデプロイ

### バックアップ戦略

- **自動**: Supabase PITR (Point-in-Time Recovery, 7日間)
- **手動**: 日次 SQL エクスポート (`pg_dump`)

### ロールバック手順

1. Vercelダッシュボードで前回デプロイに戻す
2. DB変更がある場合: Supabase PITR で復元
3. ユーザーに通知（必要に応じて）

---

## ❓ FAQ

### Q1: LLM APIコストが高騰した場合の対処は？

- トークン数制限を追加 (`MAX_TOKENS=2000`)
- キャッシュレイヤー追加（同一目標は再分解しない）
- プロバイダー切替（OpenAI → Anthropic）

### Q2: P95レイテンシが300msを超えた場合は？

1. Supabase クエリログで遅いクエリ特定
2. インデックス追加またはクエリ最適化
3. Redis キャッシュ導入（頻繁にアクセスされるデータ）

### Q3: RLSポリシーのバグを発見した場合は？

1. テストケースを追加（バグ再現）
2. `packages/schema/rls.sql` 修正
3. Supabase で SQL 実行
4. テストグリーン確認後デプロイ

### Q4: 新しいLLMプロバイダーを追加したい場合は？

```typescript
// lib/llm/adapters/gemini.ts
export class GeminiProvider implements LLMProvider {
  name = 'gemini';
  async decompose(params: DecomposeParams): Promise<DecomposeResult> {
    // Gemini API 実装
  }
}

// lib/llm/factory.ts に追加
if (provider === 'gemini') {
  return new GeminiProvider(process.env.GEMINI_API_KEY!);
}
```

---

## 🛠 トラブルシューティング

### エラー: "Missing Supabase environment variables"

→ `.env.local` ファイルが存在し、必要な変数が設定されているか確認

### テストが失敗する: "Cannot connect to Supabase"

→ Supabaseプロジェクトが起動しているか、URLとキーが正しいか確認

### LLM分解が失敗する: "Invalid JSON response"

→ LLMレスポンスをログ出力し、JSON形式が正しいか確認。Zodバリデーションエラーも確認。

### RLSエラー: "new row violates row-level security policy"

→ `user_id` が正しく設定されているか確認。認証トークンが有効か確認。

---

## 📖 参考リンク

- [Supabase RLS ドキュメント](https://supabase.com/docs/guides/auth/row-level-security)
- [Next.js App Router](https://nextjs.org/docs/app)
- [OpenAI API](https://platform.openai.com/docs/api-reference)
- [Anthropic Claude API](https://docs.anthropic.com/claude/reference)
- [Playwright ドキュメント](https://playwright.dev/docs/intro)

---

## 🔄 更新履歴

| 日付 | 変更内容 | 担当者 |
|------|---------|--------|
| 2025-10-05 | 初版作成 | Claude Code |
