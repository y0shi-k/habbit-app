'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface CheckinButtonProps {
  taskId: string;
  goalId: string;
}

export default function CheckinButton({ taskId, goalId }: CheckinButtonProps) {
  const [open, setOpen] = useState(false);
  const [minutes, setMinutes] = useState('30');
  const [note, setNote] = useState('');
  const [mood, setMood] = useState<number | undefined>();
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goalId,
          taskId,
          minutes: parseInt(minutes),
          note: note || undefined,
          mood,
        }),
      });

      if (!res.ok) {
        throw new Error('記録に失敗しました');
      }

      setOpen(false);
      setMinutes('30');
      setNote('');
      setMood(undefined);
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'エラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          記録
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>作業記録</DialogTitle>
          <DialogDescription>
            このタスクの作業時間を記録します
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="minutes">作業時間（分）*</Label>
            <Input
              id="minutes"
              type="number"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              required
              min="1"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="note">メモ（任意）</Label>
            <Textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="今日の学びや気づきを記録..."
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label>気分（任意）</Label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood(m)}
                  className={`h-10 w-10 rounded-full border-2 transition-all ${
                    mood === m
                      ? 'border-blue-500 bg-blue-100'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  {m === 1 ? '😞' : m === 2 ? '😕' : m === 3 ? '😐' : m === 4 ? '🙂' : '😄'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              キャンセル
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? '記録中...' : '記録する'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
