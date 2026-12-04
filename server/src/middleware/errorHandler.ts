import type { NextFunction, Request, Response } from 'express'
import { ZodError } from 'zod'

export class AppError extends Error {
  statusCode: number
  code: string

  constructor(statusCode: number, message: string, code = 'APP_ERROR') {
    super(message)
    this.statusCode = statusCode
    this.code = code
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    })
    return
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: err.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      })),
    })
    return
  }

  // PostgreSQL error codes
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const pgErr = err as { code: string; constraint?: string }
    if (pgErr.code === '23505') {
      res.status(409).json({
        error: 'A record with this unique identifier already exists.',
        code: 'DUPLICATE_RECORD',
      })
      return
    }
    if (pgErr.code === '23503') {
      res.status(400).json({
        error: 'Referenced record does not exist.',
        code: 'INVALID_REFERENCE',
      })
      return
    }
    if (pgErr.code === '23514') {
      res.status(400).json({
        error: 'Operation violates data integrity constraints.',
        code: 'CONSTRAINT_VIOLATION',
      })
      return
    }
    if (pgErr.code === '22P02') {
      res.status(400).json({
        error: 'Invalid identifier format.',
        code: 'INVALID_UUID',
      })
      return
    }
  }

  console.error('[API Unhandled Error]', err instanceof Error ? err.message : 'Unknown error')
  res.status(500).json({
    error: 'Internal server error',
    code: 'INTERNAL_ERROR',
  })
}
