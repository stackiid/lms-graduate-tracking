import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
export const number = (n: number) => n.toLocaleString('en-US')
export const pct = (a: number, b: number) => (b ? ((100 * a) / b).toFixed(1) + '%' : '0.0%')
export const initials = (s: string) =>
  s
    .replace('Engr. ', '')
    .split(' ')
    .map((v) => v[0])
    .slice(0, 2)
    .join('')
