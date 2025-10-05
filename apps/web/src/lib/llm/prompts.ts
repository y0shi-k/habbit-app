import { DecomposeParams } from './index';

export function buildDecomposePrompt(params: DecomposeParams): string {
  const { goalTitle, goalDescription, targetDate, weeklyHours } = params;

  return `あなたは目標分解アシスタントです。ユーザーの高レベル目標を以下に分解してください：

1. **マイルストーン**: 3-5個の中期チェックポイント（数週間〜数ヶ月）
2. **タスク**: 10-20個の実行可能アイテム（日次/週次粒度）

【目標情報】
タイトル: ${goalTitle}
${goalDescription ? `説明: ${goalDescription}` : ''}
${targetDate ? `目標日: ${targetDate}` : ''}
週次時間予算: ${weeklyHours}時間

【出力形式】
以下のJSON形式で返してください：

{
  "milestones": [
    {
      "title": "マイルストーンのタイトル",
      "order": 0,
      "dueDate": "YYYY-MM-DD"
    }
  ],
  "tasks": [
    {
      "title": "タスクのタイトル",
      "milestoneIndex": 0,
      "estimateMin": 30,
      "frequency": "daily"
    }
  ]
}

【ルール】
- マイルストーンは3-5個、目標日（あれば）に向けて均等配分
- マイルストーンがない場合（目標日未設定）は3個程度の段階的チェックポイントを作成
- タスクは10-20個、具体的で実行可能な内容
- タスクの見積時間合計が週次予算（${weeklyHours * 60}分）に収まるように調整
- frequency は "daily"（毎日）、"weekly"（毎週）、またはnull（単発）
- 単発タスクと繰り返しタスクをバランスよく含める
- タスクは小さく分割し、30分〜2時間程度の粒度にする
- milestoneIndex はマイルストーンの配列インデックス（0始まり）、マイルストーンに紐付かない場合はnull

【例】
目標: "Next.jsを習得する"
週次時間: 10時間

{
  "milestones": [
    {
      "title": "基礎理解とセットアップ完了",
      "order": 0,
      "dueDate": "2025-11-05"
    },
    {
      "title": "実践的なアプリ開発",
      "order": 1,
      "dueDate": "2025-12-05"
    },
    {
      "title": "高度な機能の習得",
      "order": 2,
      "dueDate": "2026-01-05"
    }
  ],
  "tasks": [
    {
      "title": "公式ドキュメントを読む（App Router）",
      "milestoneIndex": 0,
      "estimateMin": 120,
      "frequency": null
    },
    {
      "title": "毎日コーディング練習（30分）",
      "milestoneIndex": null,
      "estimateMin": 30,
      "frequency": "daily"
    },
    {
      "title": "サンプルプロジェクト作成",
      "milestoneIndex": 1,
      "estimateMin": 180,
      "frequency": null
    }
  ]
}

それでは、上記の目標情報を元に分解してください。JSONのみを出力し、他の説明は不要です。`;
}

export const SYSTEM_PROMPT = `あなたは経験豊富なプロジェクトマネージャーであり、ユーザーの目標を実行可能なタスクに分解する専門家です。
現実的で達成可能な計画を立て、ユーザーのモチベーション維持を重視します。`;
