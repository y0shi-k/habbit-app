import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { CreateCheckinSchema } from '@/types/checkin';
import { metrics } from '@/lib/metrics';
import { errorResponse, successResponse } from '@/types/api';

// POST /api/checkin - 日次記録作成
export async function POST(request: NextRequest) {
  const start = Date.now();

  try {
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

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      metrics.recordRequest('/api/checkin', Date.now() - start, 401);
      return NextResponse.json(errorResponse('Unauthorized'), {
        status: 401,
      });
    }

    const body = await request.json();
    const validated = CreateCheckinSchema.safeParse(body);

    if (!validated.success) {
      metrics.recordRequest('/api/checkin', Date.now() - start, 400);
      return NextResponse.json(
        errorResponse(validated.error.message, 'VALIDATION_ERROR'),
        { status: 400 }
      );
    }

    const { goal_id, task_id, date, minutes, note, mood } = validated.data;

    // 目標の存在確認（RLSで自動的にアクセス権チェック）
    const { data: goal, error: goalError } = await supabase
      .from('goals')
      .select('id')
      .eq('id', goal_id)
      .single();

    if (goalError || !goal) {
      metrics.recordRequest('/api/checkin', Date.now() - start, 404);
      return NextResponse.json(errorResponse('Goal not found'), {
        status: 404,
      });
    }

    // チェックイン作成
    const { data: checkin, error: checkinError } = await supabase
      .from('checkins')
      .insert({
        user_id: user.id,
        goal_id: goal_id,
        task_id: task_id || null,
        date: date || new Date().toISOString().split('T')[0],
        minutes,
        note: note || null,
        mood: mood || null,
      })
      .select()
      .single();

    if (checkinError || !checkin) {
      metrics.recordError('/api/checkin', checkinError?.message || 'Failed');
      metrics.recordRequest('/api/checkin', Date.now() - start, 500);
      return NextResponse.json(errorResponse('Failed to create checkin'), {
        status: 500,
      });
    }

    // タスクが指定されている場合、done_countを更新
    let updatedTask = null;
    if (task_id) {
      const { data: task, error: taskError } = await supabase
        .from('tasks')
        .select('done_count, total_count')
        .eq('id', task_id)
        .single();

      if (!taskError && task) {
        const newDoneCount = Math.min(
          task.done_count + 1,
          task.total_count
        );

        const { data: updated, error: updateError } = await supabase
          .from('tasks')
          .update({ done_count: newDoneCount })
          .eq('id', task_id)
          .select()
          .single();

        if (!updateError && updated) {
          updatedTask = updated;
        }
      }
    }

    metrics.recordRequest('/api/checkin', Date.now() - start, 201);

    return NextResponse.json(
      successResponse({
        checkin,
        updatedTask,
      }),
      { status: 201 }
    );
  } catch (error) {
    metrics.recordError(
      '/api/checkin',
      error instanceof Error ? error.message : 'Unknown'
    );
    metrics.recordRequest('/api/checkin', Date.now() - start, 500);
    return NextResponse.json(errorResponse('Internal server error'), {
      status: 500,
    });
  }
}

// GET /api/checkin - チェックイン履歴取得
export async function GET(request: NextRequest) {
  const start = Date.now();

  try {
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

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      metrics.recordRequest('GET /api/checkin', Date.now() - start, 401);
      return NextResponse.json(errorResponse('Unauthorized'), {
        status: 401,
      });
    }

    const { searchParams } = new URL(request.url);
    const goal_id = searchParams.get('goalId');

    let query = supabase
      .from('checkins')
      .select('*')
      .order('date', { ascending: false });

    if (goal_id) {
      query = query.eq('goal_id', goal_id);
    }

    const { data: checkins, error } = await query;

    if (error) {
      metrics.recordError('GET /api/checkin', error.message);
      metrics.recordRequest('GET /api/checkin', Date.now() - start, 500);
      return NextResponse.json(errorResponse('Failed to fetch checkins'), {
        status: 500,
      });
    }

    metrics.recordRequest('GET /api/checkin', Date.now() - start, 200);
    return NextResponse.json(successResponse(checkins));
  } catch (error) {
    metrics.recordError(
      'GET /api/checkin',
      error instanceof Error ? error.message : 'Unknown'
    );
    metrics.recordRequest('GET /api/checkin', Date.now() - start, 500);
    return NextResponse.json(errorResponse('Internal server error'), {
      status: 500,
    });
  }
}
