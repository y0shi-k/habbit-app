import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { CreateGoalSchema } from '@/types/goal';
import { metrics } from '@/lib/metrics';
import { errorResponse, successResponse } from '@/types/api';

// GET /api/goals - ユーザーの全目標取得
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
      metrics.recordRequest('/api/goals', Date.now() - start, 401);
      return NextResponse.json(errorResponse('Unauthorized'), {
        status: 401,
      });
    }

    const { data: goals, error } = await supabase
      .from('goals')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      metrics.recordError('/api/goals', error.message);
      metrics.recordRequest('/api/goals', Date.now() - start, 500);
      return NextResponse.json(errorResponse('Failed to fetch goals'), {
        status: 500,
      });
    }

    metrics.recordRequest('/api/goals', Date.now() - start, 200);
    return NextResponse.json(successResponse(goals));
  } catch (error) {
    metrics.recordError(
      '/api/goals',
      error instanceof Error ? error.message : 'Unknown'
    );
    metrics.recordRequest('/api/goals', Date.now() - start, 500);
    return NextResponse.json(errorResponse('Internal server error'), {
      status: 500,
    });
  }
}

// POST /api/goals - 新規目標作成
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
      metrics.recordRequest('POST /api/goals', Date.now() - start, 401);
      return NextResponse.json(errorResponse('Unauthorized'), {
        status: 401,
      });
    }

    const body = await request.json();
    const validated = CreateGoalSchema.safeParse(body);

    if (!validated.success) {
      metrics.recordRequest('POST /api/goals', Date.now() - start, 400);
      return NextResponse.json(
        errorResponse(validated.error.message, 'VALIDATION_ERROR'),
        { status: 400 }
      );
    }

    const { data: goal, error } = await supabase
      .from('goals')
      .insert({
        user_id: user.id,
        title: validated.data.title,
        description: validated.data.description || null,
        target_date: validated.data.target_date || null,
      })
      .select()
      .single();

    if (error || !goal) {
      metrics.recordError('POST /api/goals', error?.message || 'Failed');
      metrics.recordRequest('POST /api/goals', Date.now() - start, 500);
      return NextResponse.json(errorResponse('Failed to create goal'), {
        status: 500,
      });
    }

    metrics.recordRequest('POST /api/goals', Date.now() - start, 201);
    return NextResponse.json(successResponse(goal), { status: 201 });
  } catch (error) {
    metrics.recordError(
      'POST /api/goals',
      error instanceof Error ? error.message : 'Unknown'
    );
    metrics.recordRequest('POST /api/goals', Date.now() - start, 500);
    return NextResponse.json(errorResponse('Internal server error'), {
      status: 500,
    });
  }
}
