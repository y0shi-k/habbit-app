import { z } from 'zod';

// Goal schemas
export const GoalSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  title: z.string().min(1, 'タイトルは必須です'),
  description: z.string().nullable().optional(),
  target_date: z.string().nullable().optional(),
  status: z.enum(['active', 'completed', 'paused']).default('active'),
  created_at: z.string(),
  updated_at: z.string(),
});

export const CreateGoalSchema = z.object({
  title: z.string().min(1, 'タイトルは必須です').max(200),
  description: z.string().max(1000).optional(),
  target_date: z.string().optional(), // ISO date string
});

export const UpdateGoalSchema = CreateGoalSchema.partial();

// Milestone schemas
export const MilestoneSchema = z.object({
  id: z.string().uuid(),
  goal_id: z.string().uuid(),
  title: z.string().min(1),
  order: z.number().int().min(0),
  due_date: z.string().nullable().optional(),
  created_at: z.string(),
});

export const CreateMilestoneSchema = z.object({
  goal_id: z.string().uuid(),
  title: z.string().min(1).max(200),
  order: z.number().int().min(0),
  due_date: z.string().optional(),
});

// Task schemas
export const TaskSchema = z.object({
  id: z.string().uuid(),
  goal_id: z.string().uuid(),
  milestone_id: z.string().uuid().nullable().optional(),
  title: z.string().min(1),
  due_date: z.string().nullable().optional(),
  estimate_min: z.number().int().min(1).default(30),
  frequency: z.enum(['daily', 'weekly']).nullable().optional(),
  done_count: z.number().int().min(0).default(0),
  total_count: z.number().int().min(1).default(1),
  created_at: z.string(),
});

export const CreateTaskSchema = z.object({
  goal_id: z.string().uuid(),
  milestone_id: z.string().uuid().optional(),
  title: z.string().min(1).max(200),
  due_date: z.string().optional(),
  estimate_min: z.number().int().min(1).default(30),
  frequency: z.enum(['daily', 'weekly']).optional(),
  total_count: z.number().int().min(1).default(1),
});

// Type exports
export type Goal = z.infer<typeof GoalSchema>;
export type CreateGoal = z.infer<typeof CreateGoalSchema>;
export type UpdateGoal = z.infer<typeof UpdateGoalSchema>;
export type Milestone = z.infer<typeof MilestoneSchema>;
export type CreateMilestone = z.infer<typeof CreateMilestoneSchema>;
export type Task = z.infer<typeof TaskSchema>;
export type CreateTask = z.infer<typeof CreateTaskSchema>;
