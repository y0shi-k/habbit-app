import { z } from 'zod';

export const PlanSchema = z.object({
  id: z.string().uuid(),
  goal_id: z.string().uuid(),
  weekly_hours: z.number().min(0.5).max(168).default(5.0),
  model: z.string(),
  prompt_tokens: z.number().int().min(0).nullable().optional(),
  completion_tokens: z.number().int().min(0).nullable().optional(),
  created_at: z.string(),
});

export const CreatePlanRequestSchema = z.object({
  goalId: z.string().uuid(),
  weeklyHours: z.number().min(0.5).max(168).default(5.0),
  provider: z.enum(['openai', 'anthropic']).optional(),
});

export const DecomposedMilestoneSchema = z.object({
  title: z.string(),
  order: z.number().int().min(0),
  dueDate: z.string().optional(),
});

export const DecomposedTaskSchema = z.object({
  title: z.string(),
  milestoneIndex: z.number().int().min(0).optional(),
  estimateMin: z.number().int().min(1).default(30),
  frequency: z.enum(['daily', 'weekly']).optional(),
});

export const PlanResponseSchema = z.object({
  plan: PlanSchema,
  milestones: z.array(
    z.object({
      id: z.string().uuid(),
      title: z.string(),
      order: z.number().int(),
      due_date: z.string().nullable().optional(),
    })
  ),
  tasks: z.array(
    z.object({
      id: z.string().uuid(),
      milestone_id: z.string().uuid().nullable().optional(),
      title: z.string(),
      estimate_min: z.number().int(),
      frequency: z.enum(['daily', 'weekly']).nullable().optional(),
    })
  ),
});

export type Plan = z.infer<typeof PlanSchema>;
export type CreatePlanRequest = z.infer<typeof CreatePlanRequestSchema>;
export type DecomposedMilestone = z.infer<typeof DecomposedMilestoneSchema>;
export type DecomposedTask = z.infer<typeof DecomposedTaskSchema>;
export type PlanResponse = z.infer<typeof PlanResponseSchema>;
