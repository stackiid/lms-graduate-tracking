import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { m, AnimatePresence } from 'motion/react'
import { FontAwesomeIcon as Icon } from '@fortawesome/react-fontawesome'
import {
  faUserShield,
  faHeadset,
  faChalkboardTeacher,
  faCircleExclamation,
} from '@fortawesome/free-solid-svg-icons'
import { faEye, faEyeSlash } from '@fortawesome/free-regular-svg-icons'
import { accounts, demoPass, roles, useSession, type Role } from '@/lib/session'
import { Brand, Hint } from '@/components/common'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'

const schema = z.object({
  email: z.string().trim().email('Enter a valid work email.'),
  password: z.string().min(1, 'Enter your password.'),
})
const icons = {
  Admin: faUserShield,
  Coordinator: faHeadset,
  Instructor: faChalkboardTeacher,
  Viewer: faEye,
}
export default function SignIn() {
  const [see, setSee] = useState(false)
  const [remember, setRemember] = useState(true)
  const login = useSession((s) => s.login)
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: accounts.Admin.email, password: demoPass },
  })
  function fail() {
    setError('root', { message: 'Incorrect email or password. Try again or choose a demo role below.' })
  }
  const [pending, busy] = useState(false)
  async function enter(role?: Role, email?: string) {
    if (pending) return
    busy(true)
    try {
      const { signInDemo, db } = await import('@/lib/db')
      const address = role ? (await db.users.get(role))?.email : email
      const user = address && (await signInDemo(address))
      if (!user) {
        fail()
        return
      }
      login(user.role, remember, user.id)
    } catch {
      setError('root', { message: 'Allow browser storage and close older LMS tabs to sign in.' })
    } finally {
      busy(false)
    }
  }
  return (
    <div className="signin">
      <aside className="cover">
        <Brand large />
        <m.div
          className="pitch"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42 }}
        >
          <h2>
            Track every graduate <br />
            from enrollment to <br />
            verified career outcome.
          </h2>
          <p>
            Built for Pakistani vocational and technical training institutions partnering with NAVTTC,
            PSEB, and Bano Qabil.
          </p>
          <div className="facts">
            {[
              ['12,400+', 'Students tracked'],
              ['68.4%', 'Verified placement'],
              ['30/90/180d', 'Retention checks'],
            ].map(([n, label], i) => (
              <m.div
                key={label}
                initial={{ opacity: 0, y: 9 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 * i, duration: 0.33 }}
              >
                <b>{n}</b>
                <span>{label}</span>
              </m.div>
            ))}
          </div>
        </m.div>
        <footer>
          <span>Trusted by NAVTTC · PSEB · Bano Qabil</span>
          <span>Enterprise SaaS · 2026</span>
        </footer>
      </aside>
      <main className="entry">
        <m.section
          className="signin-card panel"
          aria-labelledby="signin-title"
          initial={{ opacity: 0, scale: 0.98, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.34 }}
        >
          <h1 id="signin-title">Sign in to LMS</h1>
          <p>Enter your institutional credentials or use a demo role below.</p>
          <form
            noValidate
            onSubmit={handleSubmit(({ email, password }) => {
              if (password === demoPass) return enter(undefined, email)
              else fail()
            })}
            onChange={() => clearErrors('root')}
          >
            <div>
              <label htmlFor="email">Work Email</label>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                {...register('email')}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'email-error' : undefined}
              />
              {errors.email && (
                <span className="error" role="alert" id="email-error">
                  {errors.email.message}
                </span>
              )}
            </div>
            <div>
              <label htmlFor="password">Password</label>
              <div className="relative">
                <Input
                  id="password"
                  type={see ? 'text' : 'password'}
                  className="pr-12"
                  autoComplete="current-password"
                  {...register('password')}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'pass-error' : undefined}
                />
                <button
                  type="button"
                  className="reveal"
                  onClick={() => setSee(!see)}
                  aria-label={see ? 'Hide password' : 'Show password'}
                >
                  <Icon icon={see ? faEyeSlash : faEye} />
                </button>
              </div>
              {errors.password && (
                <span id="pass-error" className="error" role="alert">
                  {errors.password.message}
                </span>
              )}
            </div>
            <div className="remember">
              <label>
                <Checkbox checked={remember} onCheckedChange={(v) => setRemember(v === true)} />
                Remember me
              </label>
              <button
                className="link"
                type="button"
                onClick={() => (errors.root ? clearErrors('root') : fail())}
              >
                {errors.root ? 'Dismiss error' : 'Preview error state'}
              </button>
            </div>
            <AnimatePresence>
              {errors.root && (
                <m.div
                  role="alert"
                  className="notice"
                  initial={{ opacity: 0, x: -5 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <Icon icon={faCircleExclamation} />
                  {errors.root.message}
                </m.div>
              )}
            </AnimatePresence>
            <Button type="submit" className="primary" disabled={pending}>
              Sign In to Dashboard
            </Button>
          </form>
          <div className="demo">
            <p>Quick Demo Role Sign-In</p>
            <div>
              {roles.map((role) => (
                <Hint label={accounts[role].access} key={role}>
                  <Button
                    type="button"
                    variant="outline"
                    className="role"
                    disabled={pending}
                    onClick={() => enter(role)}
                  >
                    <Icon icon={icons[role]} className={role.toLowerCase()} />
                    {role}
                  </Button>
                </Hint>
              ))}
            </div>
          </div>
        </m.section>
      </main>
    </div>
  )
}
