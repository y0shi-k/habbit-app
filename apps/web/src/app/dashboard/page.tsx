import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export default async function DashboardPage() {
  const user = await getUser();

  if (!user) {
    redirect('/sign-in');
  }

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

  const { data: goals } = await supabase
    .from('goals')
    .select('*')
    .order('created_at', { ascending: false });

  return (
    <div className="container mx-auto max-w-6xl px-4 py-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">ダッシュボード</h1>
          <p className="text-gray-600">ようこそ、{user.email}</p>
        </div>
        <Link href="/goals/new">
          <Button>+ 新しい目標</Button>
        </Link>
      </div>

      {!goals || goals.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>目標がまだありません</CardTitle>
            <CardDescription>
              最初の目標を作成して、習慣トラッキングを始めましょう
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/goals/new">
              <Button>目標を作成</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {goals.map((goal) => (
            <Link key={goal.id} href={`/goals/${goal.id}`}>
              <Card className="h-full transition-shadow hover:shadow-lg">
                <CardHeader>
                  <CardTitle>{goal.title}</CardTitle>
                  <CardDescription>
                    {goal.target_date
                      ? `目標: ${new Date(goal.target_date).toLocaleDateString('ja-JP')}`
                      : '目標日未設定'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="line-clamp-3 text-sm text-gray-600">
                    {goal.description || 'タスクを確認してください'}
                  </p>
                  <div className="mt-4">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${
                        goal.status === 'active'
                          ? 'bg-green-100 text-green-800'
                          : goal.status === 'completed'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {goal.status === 'active'
                        ? '進行中'
                        : goal.status === 'completed'
                        ? '完了'
                        : '一時停止'}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
