import { NextRequest, NextResponse } from 'next/server';
import { createLLMProvider } from '@/lib/llm/factory';
import { CreatePlanRequestSchema } from '@/types/plan';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { metrics } from '@/lib/metrics';
import { errorResponse, successResponse } from '@/types/api';

export async function POST(request: NextRequest) {
  const start = Date.now();

  try {
    // 認証チェック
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
              // Server Component - ignore cookie setting
            }
          },
        },
      }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      metrics.recordRequest('/api/plan', Date.now() - start, 401);
      return NextResponse.json(errorResponse('Unauthorized'), {
        status: 401,
      });
    }

    // リクエスト検証
    const body = await request.json();
    const validated = CreatePlanRequestSchema.safeParse(body);

    if (!validated.success) {
      metrics.recordRequest('/api/plan', Date.now() - start, 400);
      return NextResponse.json(
        errorResponse(validated.error.message, 'VALIDATION_ERROR'),
        { status: 400 }
      );
    }

    const { goalId, weeklyHours, provider } = validated.data;

    // 目標の存在確認とアクセス権チェック（RLSで自動的に適用される）
    const { data: goal, error: goalError } = await supabase
      .from('goals')
      .select('id, title, description, target_date')
      .eq('id', goalId)
      .single();

    if (goalError || !goal) {
      metrics.recordRequest('/api/plan', Date.now() - start, 404);
      return NextResponse.json(errorResponse('Goal not found'), {
        status: 404,
      });
    }

    // LLMで分解
    const llmProvider = createLLMProvider(provider);
    const decomposed = await llmProvider.decompose({
      goalTitle: goal.title,
      goalDescription: goal.description || undefined,
      targetDate: goal.target_date || undefined,
      weeklyHours,
    });

    // トランザクション開始：plan, milestones, tasks を一括作成
    const { data: plan, error: planError } = await supabase
      .from('plans')
      .insert({
        goal_id: goalId,
        weekly_hours: weeklyHours,
        model: decomposed.model,
        prompt_tokens: decomposed.promptTokens,
        completion_tokens: decomposed.completionTokens,
      })
      .select()
      .single();

    if (planError || !plan) {
      metrics.recordError('/api/plan', planError?.message || 'Failed to create plan');
      metrics.recordRequest('/api/plan', Date.now() - start, 500);
      return NextResponse.json(errorResponse('Failed to create plan'), {
        status: 500,
      });
    }

    // マイルストーン作成
    const milestonesData = decomposed.milestones.map((m) => ({
      goal_id: goalId,
      title: m.title,
      order: m.order,
      due_date: m.dueDate || null,
    }));

    const { data: createdMilestones, error: milestonesError } =
      await supabase.from('milestones').insert(milestonesData).select();

    if (milestonesError || !createdMilestones) {
      metrics.recordError('/api/plan', milestonesError?.message || 'Failed to create milestones');
      metrics.recordRequest('/api/plan', Date.now() - start, 500);
      return NextResponse.json(
        errorResponse('Failed to create milestones'),
        { status: 500 }
      );
    }

    // タスク作成（milestoneIndexをmilestone_idに変換）
    const tasksData = decomposed.tasks.map((t) => {
      const milestoneId =
        t.milestoneIndex !== undefined && t.milestoneIndex !== null
          ? createdMilestones[t.milestoneIndex]?.id
          : null;

      return {
        goal_id: goalId,
        milestone_id: milestoneId,
        title: t.title,
        estimate_min: t.estimateMin,
        frequency: t.frequency || null,
        total_count: t.frequency ? 7 : 1, // 週7回または1回
      };
    });

    const { data: createdTasks, error: tasksError } = await supabase
      .from('tasks')
      .insert(tasksData)
      .select();

    if (tasksError || !createdTasks) {
      metrics.recordError('/api/plan', tasksError?.message || 'Failed to create tasks');
      metrics.recordRequest('/api/plan', Date.now() - start, 500);
      return NextResponse.json(errorResponse('Failed to create tasks'), {
        status: 500,
      });
    }

    metrics.recordRequest('/api/plan', Date.now() - start, 200);

    return NextResponse.json(
      successResponse({
        plan,
        milestones: createdMilestones,
        tasks: createdTasks,
      })
    );
  } catch (error) {
    metrics.recordError(
      '/api/plan',
      error instanceof Error ? error.message : 'Unknown error'
    );
    metrics.recordRequest('/api/plan', Date.now() - start, 500);

    return NextResponse.json(
      errorResponse('Internal server error'),
      { status: 500 }
    );
  }
}
