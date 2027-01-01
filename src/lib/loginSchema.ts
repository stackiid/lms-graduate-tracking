import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
export const validateLogin = zodResolver(
  z.object({
    email: z.string().trim().max(254, 'Email is too long.').email('Enter a valid work email.'),
    password: z.string().min(1, 'Enter your password.').max(128, 'Password is too long.'),
  })
)
