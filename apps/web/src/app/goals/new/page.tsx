'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function NewGoalPage() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [weeklyHours, setWeeklyHours] = useState('10');
  const [loading, setLoading] = useState(false);
  const [decomposing, setDecomposing] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // 1. 目標作成
      const goalRes = await fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          target_date: targetDate || undefined,
        }),
      });

      if (!goalRes.ok) {
        const data = await goalRes.json();
        throw new Error(data.error || '目標の作成に失敗しました');
      }

      const goalData = await goalRes.json();
      const goalId = goalData.data.id;

      // 2. LLMで分解
      setDecomposing(true);
      const planRes = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goalId,
          weeklyHours: parseFloat(weeklyHours),
        }),
      });

      if (!planRes.ok) {
        const data = await planRes.json();
        throw new Error(data.error || 'タスク分解に失敗しました');
      }

      // 3. 目標詳細ページへ
      router.push(`/goals/${goalId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'エラーが発生しました');
    } finally {
      setLoading(false);
      setDecomposing(false);
    }
  };

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <Card>
        <CardHeader>
          <CardTitle>新しい目標を作成</CardTitle>
          <CardDescription>
            目標を入力すると、LLMが自動的にタスクに分解します
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="rounded-md bg-red-50 p-3 text-sm text-red-800">
                {error}
              </div>
            )}

            {decomposing && (
              <div className="rounded-md bg-blue-50 p-3 text-sm text-blue-800">
                🤖 LLMがタスクを分解中... (数秒かかります)
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="title">目標タイトル *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="例: Next.jsを習得する"
                maxLength={200}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">詳細説明</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="目標の詳細や背景を入力してください"
                rows={4}
                maxLength={1000}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="targetDate">目標達成日</Label>
                <Input
                  id="targetDate"
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="weeklyHours">週の学習時間（時間）*</Label>
                <Input
                  id="weeklyHours"
                  type="number"
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(e.target.value)}
                  required
                  min="0.5"
                  max="168"
                  step="0.5"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                disabled={loading}
              >
                キャンセル
              </Button>
              <Button type="submit" disabled={loading} className="flex-1">
                {loading
                  ? decomposing
                    ? 'タスク分解中...'
                    : '作成中...'
                  : '作成してタスク分解'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
