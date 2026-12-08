import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { query } from '../db/pool.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { AppError } from '../middleware/errorHandler.js'
import { generateCode } from '../utils/codes.js'
import { sanitizeText } from '../utils/sanitize.js'

const router = Router()

router.use(requireAuth, requireRole('admin'))

const SHIFT_OPTIONS = [
  'Morning (06:00-14:00)',
  'Afternoon (14:00-22:00)',
  'Night (22:00-06:00)',
  'Rotational',
] as const

const createStaffSchema = z.object({
  fullName: z.string().transform(sanitizeText).pipe(z.string().min(2, 'Full name must be at least 2 characters').max(120)),
  email: z.string().trim().email('Valid email is required').max(160),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  role: z.enum(['admin', 'staff']),
  department: z.string().transform(sanitizeText).pipe(z.string().min(2).max(80)).default('Ground Operations'),
  post: z.string().transform(sanitizeText).pipe(z.string().min(2, 'Post is required').max(80)).default('Terminal Operations Agent'),
  shift: z.enum(SHIFT_OPTIONS).default('Morning (06:00-14:00)'),
  monthlySalary: z.coerce.number().int().min(0, 'Salary must be 0 or higher').max(1000000).default(3500),
})

const updateStaffSchema = z.object({
  fullName: z.string().transform(sanitizeText).pipe(z.string().min(2).max(120)).optional(),
  role: z.enum(['admin', 'staff']).optional(),
  department: z.string().transform(sanitizeText).pipe(z.string().min(2).max(80)).optional(),
  post: z.string().transform(sanitizeText).pipe(z.string().min(2).max(80)).optional(),
  shift: z.enum(SHIFT_OPTIONS).optional(),
  monthlySalary: z.coerce.number().int().min(0).max(1000000).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).max(128).optional(),
})

interface StaffRow {
  id: string
  staff_code: string
  full_name: string
  email: string
  role: 'admin' | 'staff'
  department: string
  post: string
  shift: string
  monthly_salary: number
  is_active: boolean
  last_login_at: string | null
  created_at: string
}

function mapStaff(r: StaffRow) {
  return {
    id: r.id,
    staffCode: r.staff_code,
    fullName: r.full_name,
    email: r.email,
    role: r.role,
    department: r.department,
    post: r.post,
    shift: r.shift,
    monthlySalary: r.monthly_salary,
    isActive: r.is_active,
    lastLoginAt: r.last_login_at,
    createdAt: r.created_at,
  }
}

router.get('/', async (_req, res) => {
  const result = await query<StaffRow>(
    `SELECT id, staff_code, full_name, email, role, department, post, shift, monthly_salary, is_active, last_login_at, created_at
     FROM staff
     ORDER BY created_at ASC`
  )

  res.json({
    staff: result.rows.map(mapStaff),
  })
})

router.post('/', async (req, res) => {
  const data = createStaffSchema.parse(req.body)
  const normalizedEmail = data.email.toLowerCase()
  const passwordHash = await bcrypt.hash(data.password, 10)
  const staffCode = generateCode('STF').slice(0, 16)

  const result = await query<StaffRow>(
    `INSERT INTO staff (staff_code, full_name, email, password_hash, role, department, post, shift, monthly_salary)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id, staff_code, full_name, email, role, department, post, shift, monthly_salary, is_active, last_login_at, created_at`,
    [
      staffCode,
      data.fullName,
      normalizedEmail,
      passwordHash,
      data.role,
      data.department,
      data.post,
      data.shift,
      data.monthlySalary,
    ]
  )

  res.status(201).json({
    staff: mapStaff(result.rows[0]),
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

  const result = await query<StaffRow>(
    `UPDATE staff
     SET
       full_name = COALESCE($2, full_name),
       role = COALESCE($3, role),
       department = COALESCE($4, department),
       post = COALESCE($5, post),
       shift = COALESCE($6, shift),
       monthly_salary = COALESCE($7, monthly_salary),
       is_active = COALESCE($8, is_active),
       password_hash = COALESCE($9, password_hash),
       updated_at = NOW()
     WHERE id = $1
     RETURNING id, staff_code, full_name, email, role, department, post, shift, monthly_salary, is_active, last_login_at, created_at`,
    [
      staffId,
      updates.fullName ?? null,
      updates.role ?? null,
      updates.department ?? null,
      updates.post ?? null,
      updates.shift ?? null,
      updates.monthlySalary ?? null,
      updates.isActive ?? null,
      passwordHash,
    ]
  )

  res.json({
    staff: mapStaff(result.rows[0]),
  })
})

export default router
