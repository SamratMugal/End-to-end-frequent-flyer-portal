import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { env } from '../config/env.js'
import { query } from '../db/pool.js'
import { requireAuth } from '../middleware/auth.js'
import { AppError } from '../middleware/errorHandler.js'

const router = Router()

const loginSchema = z.object({
  email: z.string().trim().email('Valid staff email is required'),
  password: z.string().min(1, 'Password is required'),
})

router.post('/login', async (req, res) => {
  const { email, password } = loginSchema.parse(req.body)
  const normalizedEmail = email.toLowerCase()

  const result = await query<{
    id: string
    staff_code: string
    full_name: string
    email: string
    password_hash: string
    role: 'admin' | 'staff'
    department: string
    post: string
    shift: string
    is_active: boolean
  }>(
    `SELECT id, staff_code, full_name, email, password_hash, role, department, post, shift, is_active
     FROM staff
     WHERE LOWER(email) = $1`,
    [normalizedEmail]
  )

  if (result.rowCount === 0) {
    throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS')
  }

  const staff = result.rows[0]
  if (!staff.is_active) {
    throw new AppError(403, 'This staff account has been deactivated. Contact an administrator.', 'ACCOUNT_DISABLED')
  }

  const passwordMatches = await bcrypt.compare(password, staff.password_hash)
  if (!passwordMatches) {
    throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS')
  }

  await query('UPDATE staff SET last_login_at = NOW(), updated_at = NOW() WHERE id = $1', [staff.id])

  const token = jwt.sign(
    { sub: staff.id, role: staff.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  )

  res.json({
    token,
    staff: {
      id: staff.id,
      staffCode: staff.staff_code,
      fullName: staff.full_name,
      email: staff.email,
      role: staff.role,
      department: staff.department,
      post: staff.post,
      shift: staff.shift,
    },
  })
})

router.post('/logout', requireAuth, (_req, res) => {
  res.json({ message: 'Signed out successfully.' })
})

router.get('/me', requireAuth, (req, res) => {
  res.json({ staff: req.staff })
})

export default router
