const { z } = require('zod');

const passwordPolicy = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .refine(
    (val) => Buffer.byteLength(val, 'utf8') <= 72,
    'Password must be 72 bytes or fewer'
  )
  .regex(/[A-Za-z]/, 'Password must contain at least one letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80, 'Name is too long'),
  email: z.string().trim().email('Valid email is required').max(254, 'Email is too long'),
  password: passwordPolicy,
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const MAX_AVATAR_DATA_URL_BYTES = 210000; // ~150 KB binary in base64

const avatarSchema = z
  .string()
  .refine(
    (val) => {
      if (val === '') return true;
      const match = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(val);
      return match && val.length <= MAX_AVATAR_DATA_URL_BYTES;
    },
    { message: 'Avatar must be a PNG, JPEG, or WEBP image under 150 KB' }
  );

const profileSchema = z.object({
  name: z.string().trim().min(1, 'Name cannot be empty').max(80, 'Name is too long').optional(),
  phone: z.string().trim().max(20, 'Phone number is too long').optional(),
  state: z.string().trim().max(60, 'State is too long').optional(),
  district: z.string().trim().max(60, 'District is too long').optional(),
  bio: z.string().trim().max(160, 'Bio must be 160 characters or less').optional(),
  userType: z.enum(['farmer', 'trader', 'household', 'other']).optional(),
  avatarColor: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid avatar color')
    .optional(),
  avatar: avatarSchema.optional(),
});

const preferencesSchema = z.object({
  defaultMarket: z.string().trim().max(80).optional(),
  defaultHorizon: z.union([z.literal(7), z.literal(14)]).optional(),
  unitPreference: z.enum(['kg', 'quintal']).optional(),
  compactTables: z.boolean().optional(),
  notifications: z
    .object({
      inApp: z.boolean().optional(),
      email: z.boolean().optional(),
      priceAlerts: z.boolean().optional(),
      weeklyDigest: z.boolean().optional(),
    })
    .optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordPolicy,
});

const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
});

const resetPasswordSchema = z.object({
  token: z.string().trim().min(1, 'Reset token is required'),
  password: passwordPolicy,
});

const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Password confirmation is required'),
});

const watchlistSchema = z.object({
  commodityId: z.string().trim().min(1, 'Valid commodityId is required'),
  market: z.string().trim().max(100, 'marketName must be 100 characters or less').optional().default(''),
});

const createAlertSchema = z.object({
  commodityId: z.string().trim().min(1, 'Valid commodityId is required'),
  marketName: z
    .string()
    .trim()
    .min(1, 'marketName is required')
    .max(100, 'marketName must be 100 characters or less'),
  condition: z.enum(['above', 'below'], {
    errorMap: () => ({ message: 'condition must be "above" or "below"' }),
  }),
  targetPrice: z.coerce
    .number({ invalid_type_error: 'targetPrice must be a non-negative number' })
    .finite('targetPrice must be a finite number')
    .min(0, 'targetPrice must be a non-negative number')
    .max(10000000, 'targetPrice is too large'),
});

const updateAlertSchema = z.object({
  condition: z
    .enum(['above', 'below'], {
      errorMap: () => ({ message: 'condition must be "above" or "below"' }),
    })
    .optional(),
  targetPrice: z.coerce
    .number({ invalid_type_error: 'targetPrice must be a non-negative number' })
    .finite('targetPrice must be a finite number')
    .min(0, 'targetPrice must be a non-negative number')
    .max(10000000, 'targetPrice is too large')
    .optional(),
  isActive: z.boolean({ invalid_type_error: 'isActive must be a boolean' }).optional(),
});

function validateBody(schema, body) {
  const parsed = schema.safeParse(body || {});
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      ok: false,
      message: firstIssue?.message || 'Invalid request data',
    };
  }
  return { ok: true, data: parsed.data };
}

module.exports = {
  registerSchema,
  loginSchema,
  profileSchema,
  preferencesSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  deleteAccountSchema,
  watchlistSchema,
  createAlertSchema,
  updateAlertSchema,
  validateBody,
};
