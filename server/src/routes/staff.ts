import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { query } from '../db/pool.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { AppError } from '../middleware/errorHandler.js'
import { generateCode } from '../utils/codes.js'

const router = Router()

router.use(requireAuth, requireRole('admin'))

const createStaffSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email is required').max(160),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  role: z.enum(['admin', 'staff']),
  department: z.string().trim().min(2).max(80).default('Ground Operations'),
})

const updateStaffSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  role: z.enum(['admin', 'staff']).optional(),
  department: z.string().trim().min(2).max(80).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).max(128).optional(),
})

router.get('/', async (_req, res) => {
  const result = await query<{
    id: string
    staff_code: string
    full_name: string
    email: string
    role: 'admin' | 'staff'
    department: string
    is_active: boolean
    last_login_at: string | null
    created_at: string
  }>(
    `SELECT id, staff_code, full_name, email, role, department, is_active, last_login_at, created_at
     FROM staff
     ORDER BY created_at ASC`
  )

  res.json({
    staff: result.rows.map((r) => ({
      id: r.id,
      staffCode: r.staff_code,
      fullName: r.full_name,
      email: r.email,
      role: r.role,
      department: r.department,
      isActive: r.is_active,
      lastLoginAt: r.last_login_at,
      createdAt: r.created_at,
    })),
  })
})

router.post('/', async (req, res) => {
  const data = createStaffSchema.parse(req.body)
  const normalizedEmail = data.email.toLowerCase()
  const passwordHash = await bcrypt.hash(data.password, 10)
  const staffCode = generateCode('STF').slice(0, 16)

  const result = await query<{
    id: string
    staff_code: string
    full_name: string
    email: string
    role: 'admin' | 'staff'
    department: string
    is_active: boolean
    created_at: string
  }>(
    `INSERT INTO staff (staff_code, full_name, email, password_hash, role, department)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, staff_code, full_name, email, role, department, is_active, created_at`,
    [staffCode, data.fullName, normalizedEmail, passwordHash, data.role, data.department]
  )

  const row = result.rows[0]
  res.status(201).json({
    staff: {
      id: row.id,
      staffCode: row.staff_code,
      fullName: row.full_name,
      email: row.email,
      role: row.role,
      department: row.department,
      isActive: row.is_active,
      lastLoginAt: null,
      createdAt: row.created_at,
    },
  })
})

router.patch('/:id', async (req, res) => {
  const staffId = z.string().uuid().parse(req.params.id)
  const updates = updateStaffSchema.parse(req.body)

  if (req.staff?.id === staffId && updates.isActive === false) {
    throw new AppError(400, 'You cannot deactivate your own active administrator account.', 'SELF_DEACTIVATE')
  }
  if (req.staff?.id === staffId && updates.role === 'staff') {
    throw new AppError(400, 'You cannot demote your own active administrator account.', 'SELF_DEMOTE')
  }

  const existing = await query<{ id: string }>('SELECT id FROM staff WHERE id = $1', [staffId])
  if (existing.rowCount === 0) {
    throw new AppError(404, 'Staff member not found.', 'NOT_FOUND')
  }

  const passwordHash = updates.password ? await bcrypt.hash(updates.password, 10) : null

  const result = await query<{
    id: string
    staff_code: string
    full_name: string
    email: string
    role: 'admin' | 'staff'
    department: string
    is_active: boolean
    last_login_at: string | null
    created_at: string
  }>(
    `UPDATE staff
     SET
       full_name = COALESCE($2, full_name),
       role = COALESCE($3, role),
       department = COALESCE($4, department),
       is_active = COALESCE($5, is_active),
       password_hash = COALESCE($6, password_hash),
       updated_at = NOW()
     WHERE id = $1
     RETURNING id, staff_code, full_name, email, role, department, is_active, last_login_at, created_at`,
    [
      staffId,
      updates.fullName ?? null,
      updates.role ?? null,
      updates.department ?? null,
      updates.isActive ?? null,
      passwordHash,
    ]
  )

  const row = result.rows[0]
  res.json({
    staff: {
      id: row.id,
      staffCode: row.staff_code,
      fullName: row.full_name,
      email: row.email,
      role: row.role,
      department: row.department,
      isActive: row.is_active,
      lastLoginAt: row.last_login_at,
      createdAt: row.created_at,
    },
  })
})

export default router
