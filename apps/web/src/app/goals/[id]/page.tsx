import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import CheckinButton from '@/components/checkin-button';

export default async function GoalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getUser();
  if (!user) redirect('/sign-in');

  const { id } = await params;

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component - ignore
          }
        },
      },
    }
  );

  const { data: goal } = await supabase
    .from('goals')
    .select('*')
    .eq('id', id)
    .single();

  if (!goal) {
    return <div>目標が見つかりません</div>;
  }

  const { data: milestones } = await supabase
    .from('milestones')
    .select('*')
    .eq('goal_id', id)
    .order('order');

  const { data: tasks } = await supabase
    .from('tasks')
    .select('*')
    .eq('goal_id', id)
    .order('created_at');

  const { data: checkins } = await supabase
    .from('checkins')
    .select('*')
    .eq('goal_id', id)
    .order('date', { ascending: false })
    .limit(10);

  const totalMinutes = checkins?.reduce((sum, c) => sum + c.minutes, 0) || 0;
  const totalHours = Math.floor(totalMinutes / 60);
  const totalMins = totalMinutes % 60;

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <Link href="/dashboard" className="mb-2 text-sm text-blue-600 hover:underline">
            ← ダッシュボードに戻る
          </Link>
          <h1 className="text-3xl font-bold">{goal.title}</h1>
          {goal.description && <p className="mt-2 text-gray-600">{goal.description}</p>}
          {goal.target_date && (
            <p className="mt-1 text-sm text-gray-500">
              目標日: {new Date(goal.target_date).toLocaleDateString('ja-JP')}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* マイルストーン */}
          {milestones && milestones.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>マイルストーン</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {milestones.map((m) => (
                  <div key={m.id} className="rounded-lg border p-3">
                    <div className="flex items-start justify-between">
                      <h3 className="font-medium">{m.title}</h3>
                      {m.due_date && (
                        <span className="text-xs text-gray-500">
                          {new Date(m.due_date).toLocaleDateString('ja-JP')}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* タスク */}
          <Card>
            <CardHeader>
              <CardTitle>タスク一覧</CardTitle>
              <CardDescription>
                {tasks?.length || 0}個のタスク
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {tasks && tasks.length > 0 ? (
                tasks.map((task) => {
                  const progress = task.total_count > 0
                    ? Math.round((task.done_count / task.total_count) * 100)
                    : 0;

                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between rounded-lg border p-3"
                    >
                      <div className="flex-1">
                        <h4 className="font-medium">{task.title}</h4>
                        <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                          <span>{task.estimate_min}分</span>
                          {task.frequency && (
                            <span className="rounded bg-blue-100 px-2 py-0.5 text-blue-800">
                              {task.frequency === 'daily' ? '毎日' : '毎週'}
                            </span>
                          )}
                          <span>
                            {task.done_count}/{task.total_count}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-sm font-medium text-gray-700">
                          {progress}%
                        </div>
                        <CheckinButton taskId={task.id} goalId={id} />
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-gray-500">タスクがありません</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* サイドバー */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>累計時間</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">
                {totalHours}時間{totalMins}分
              </p>
              <p className="mt-1 text-sm text-gray-500">
                {checkins?.length || 0}回の記録
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>最近の記録</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {checkins && checkins.length > 0 ? (
                checkins.slice(0, 5).map((c) => (
                  <div key={c.id} className="rounded border p-2 text-sm">
                    <div className="flex justify-between">
                      <span>{new Date(c.date).toLocaleDateString('ja-JP')}</span>
                      <span className="font-medium">{c.minutes}分</span>
                    </div>
                    {c.note && (
                      <p className="mt-1 text-xs text-gray-600">{c.note}</p>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500">記録がありません</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
