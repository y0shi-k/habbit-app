import { z } from 'zod';

export const CheckinSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  goal_id: z.string().uuid(),
  task_id: z.string().uuid().nullable().optional(),
  date: z.string(), // ISO date string
  minutes: z.number().int().min(1),
  note: z.string().nullable().optional(),
  mood: z.number().int().min(1).max(5).nullable().optional(),
  created_at: z.string(),
});

export const CreateCheckinSchema = z.object({
  goal_id: z.string().uuid(),
  task_id: z.string().uuid().optional(),
  date: z.string().optional(), // defaults to today
  minutes: z.number().int().min(1, '時間は1分以上必要です'),
  note: z.string().max(500).optional(),
  mood: z.number().int().min(1).max(5).optional(),
});

export type Checkin = z.infer<typeof CheckinSchema>;
export type CreateCheckin = z.infer<typeof CreateCheckinSchema>;
