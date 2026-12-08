import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { query } from '../db/pool.js'
import { AppError } from './errorHandler.js'

export type StaffRole = 'admin' | 'staff'

export interface AuthenticatedStaff {
  id: string
  staffCode: string
  fullName: string
  email: string
  role: StaffRole
  department: string
  post: string
  shift: string
}

declare global {
  namespace Express {
    interface Request {
      staff?: AuthenticatedStaff
    }
  }
}

interface JwtPayload {
  sub: string
  role: StaffRole
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const header = req.headers.authorization
    if (!header || !header.startsWith('Bearer ')) {
      throw new AppError(401, 'Authentication token is required.', 'UNAUTHORIZED')
    }

    const token = header.slice('Bearer '.length).trim()
    let decoded: JwtPayload
    try {
      decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload
    } catch {
      throw new AppError(401, 'Invalid or expired authentication token.', 'INVALID_TOKEN')
    }

    const res = await query<{
      id: string
      staff_code: string
      full_name: string
      email: string
      role: StaffRole
      department: string
      post: string
      shift: string
      is_active: boolean
    }>(
      `SELECT id, staff_code, full_name, email, role, department, post, shift, is_active
       FROM staff WHERE id = $1`,
      [decoded.sub]
    )

    if (res.rowCount === 0 || !res.rows[0].is_active) {
      throw new AppError(401, 'Staff account is inactive or no longer exists.', 'ACCOUNT_INACTIVE')
    }

    const row = res.rows[0]
    req.staff = {
      id: row.id,
      staffCode: row.staff_code,
      fullName: row.full_name,
      email: row.email,
      role: row.role,
      department: row.department,
      post: row.post,
      shift: row.shift,
    }
    next()
  } catch (err) {
    next(err)
  }
}

export function requireRole(...allowedRoles: StaffRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.staff) {
      next(new AppError(401, 'Authentication required.', 'UNAUTHORIZED'))
      return
    }
    if (!allowedRoles.includes(req.staff.role)) {
      next(new AppError(403, 'Insufficient permissions for this operation.', 'FORBIDDEN'))
      return
    }
    next()
  }
}
