import { z } from 'zod';

// API Response wrappers
export const ApiSuccessSchema = z.object({
  success: z.literal(true),
  data: z.unknown(),
});

export const ApiErrorSchema = z.object({
  success: z.literal(false),
  error: z.string(),
  code: z.string().optional(),
});

export const ApiResponseSchema = z.union([ApiSuccessSchema, ApiErrorSchema]);

export type ApiSuccess<T = unknown> = {
  success: true;
  data: T;
};

export type ApiError = {
  success: false;
  error: string;
  code?: string;
};

export type ApiResponse<T = unknown> = ApiSuccess<T> | ApiError;

// Helper functions
export function successResponse<T>(data: T): ApiSuccess<T> {
  return { success: true, data };
}

export function errorResponse(error: string, code?: string): ApiError {
  return { success: false, error, code };
}
