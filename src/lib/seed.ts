import { courses, instructors, orgs, outcomes, type Student } from './records'

const first = [
  'Hamza',
  'Nida',
  'Hassan',
  'Rehan',
  'Alina',
  'Abdullah',
  'Maryam',
  'Sana',
  'Ammar',
  'Kiran',
  'Asad',
  'Ahmed',
  'Danish',
  'Urooj',
  'Usama',
  'Fariha',
  'Faisal',
  'Areeba',
  'Hiba',
  'Junaid',
  'Kashif',
  'Fatima',
  'Laiba',
  'Saad',
  'Alia',
  'Maaz',
  'Mahnoor',
  'Faraz',
  'Ayesha',
  'Ali',
  'Iqra',
  'Sidra',
  'Ahmed Raza',
  'Taimur',
  'Hania',
  'Shayan',
  'Aisha',
  'Samina',
  'Taha',
  'Zoya',
]
const last = [
  'Ahmed',
  'Farooq',
  'Raza',
  'Anwar',
  'Ali',
  'Malik',
  'Rana',
  'Tariq',
  'Kamran',
  'Bukhari',
  'Khan',
  'Mirza',
  'Shah',
  'Noor',
  'Sheikh',
  'Hameed',
  'Hussain',
  'Mir',
  'Saeed',
  'Javed',
  'Shafiq',
  'Sultan',
  'Khalid',
  'Abbas',
  'Rasheed',
  'Nawaz',
  'Rauf',
  'Amin',
  'Iqbal',
  'Khan Lodhi',
  'Dar',
  'Awan',
  'Jamil',
]
const cities = [
  'Lahore',
  'Karachi',
  'Islamabad',
  'Peshawar',
  'Multan',
  'Quetta',
  'Rawalpindi',
  'Faisalabad',
]
const codes = ['LHR', 'KHI', 'ISB', 'PEW', 'MUX', 'UET', 'RWP', 'FSD']
const companies = [
  'Nexa Labs',
  'Atlas Digital',
  'Northstar Software',
  'Indus Studio',
  'Bridgeworks',
  'Summit Systems',
  'Alif Technologies',
  'Cedar Cloud',
]
const titles = [
  'Full-Stack Developer',
  'Python Developer',
  'Mobile App Developer',
  'Cloud Engineer',
  'SEO Specialist',
  'Visual Designer',
]
// Rows are institutional totals, columns are course totals.
const seats = [
  [135, 102, 81, 68, 52, 42],
  [95, 71, 59, 47, 37, 31],
  [84, 63, 51, 42, 34, 26],
  [36, 26, 21, 18, 14, 13],
]
const featured = [
  ['Hassan Raza Bukhari', 0, 0, 0, 'NAV-LHR-09'],
  ['Maryam Tahir', 1, 3, 1, 'PSEB-KHI-14'],
  ['Hamza Tariq Mehmood', 2, 1, 2, 'BQ-ISB-05'],
  ['Bilal Ahmed Khan', 0, 4, 3, 'NAV-PEW-03'],
  ['Daniyal Raza', 2, 1, 2, 'BQ-ISB-05'],
  ['Hira Nawaz', 0, 5, 0, 'NAV-LHR-11'],
  ['Zainab Fatima', 0, 0, 4, 'NAV-MUX-04'],
  ['Saadullah Qureshi', 1, 0, 0, 'PSEB-LHR-02'],
  ['Ayesha Siddiqui', 2, 0, 1, 'BQ-KHI-07'],
  ['Umar Farooq', 3, 0, 2, 'INT-ISB-10'],
] as const
function generator(seed: number) {
  let s = seed
  const random = () => {
    s = (1664525 * s + 1013904223) >>> 0
    return s / 4294967296
  }
  function shuffle<T>(items: T[]) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[items[i], items[j]] = [items[j], items[i]]
    }
    return items
  }
  return { random, shuffle }
}
export function seedYear(year = '2026'): Student[] {
  const past = year === '2025'
  const { random, shuffle } = generator(Number(year))
  const sample = <T>(list: T[]) => list[Math.floor(random() * list.length)]
  const roster: Student[] = []
  const names = shuffle(last.flatMap((s) => first.map((f) => f + ' ' + s)))
  let b = 0
  seats.forEach((group, o) =>
    group.forEach((n, c) => {
      const special = featured.filter((f) => f[1] === o && f[2] === c)
      const batches = Array.from({ length: [3, 2, 1, 1][o] }, (_, k) => {
        const f = special.filter((v, i, a) => a.findIndex((x) => x[4] === v[4]) === i)[k]
        const city = f?.[3] ?? (b + c) % 8
        const code = f?.[4] ?? ['NAV', 'PSEB', 'BQ', 'INT'][o] + '-' + codes[city] + '-' + (20 + b)
        const instructor = instructors[b++ % instructors.length]
        return { city: cities[city], batch: code, instructor }
      })
      for (let i = 0; i < (past ? Math.floor(n / 2) : n); i++) {
        const f = !past ? special[i] : undefined
        const assigned = batches.find((v) => v.batch === f?.[4]) ?? batches[i % batches.length]
        const order = f ? featured.indexOf(f) : 100 + random()
        roster.push({
          ...assigned,
          name: f?.[0] ?? names.pop()!,
          org: orgs[o],
          course: courses[c],
          year,
          order,
          status: 'Enrolled',
          id: '',
          cnic: '',
          month: 0,
          days: 30,
          checked: false,
        })
      }
    })
  )
  roster.sort((a, b) => a.order - b.order)
  roster.forEach((r, i) => {
    r.order = i
    r.id =
      'LMS-' +
      year +
      '-' +
      String(past ? roster.length - i : ((417 - i + 1248) % 1248) + 1).padStart(4, '0')
    r.cnic = '00000-' + String((past ? 3000000 : 2000000) + i * 61) + '-' + (i % 10)
  })
  const placed: Student[] = [],
    other: Student[] = []
  orgs.forEach((org, o) => {
    const all = roster.filter((r) => r.org === org)
    const group = past
      ? shuffle(all)
      : [
          ...all.filter((r) => [1, 4, 5].includes(r.order)),
          ...shuffle(all.filter((r) => r.order >= 6 && r.order <= 9)),
          ...shuffle(all.filter((r) => r.order > 9)),
        ]
    const g = past ? Math.floor(all.length * 0.7) : [350, 240, 220, 82][o]
    const p = past ? Math.floor(g * 0.63) : [252, 181, 134, 43][o]
    const d = past ? Math.floor(all.length * 0.1) : [44, 31, 27, 12][o]
    group.slice(0, g).forEach((r) => {
      r.status = 'Graduated'
      r.month = Math.floor(random() * 12)
    })
    placed.push(...group.slice(0, p))
    other.push(...group.slice(p, g))
    const dropped = all.filter((r) => !past && r.order === 3)
    dropped.push(...group.slice(g, g + d - dropped.length))
    dropped.forEach((r) => {
      r.status = 'Dropped'
    })
  })
  const top = past ? [] : [roster[1], roster[4], roster[5]]
  const jobs = [...top, ...shuffle(placed.filter((s) => !top.includes(s)))]
  const verified = new Set([
    ...top.slice(0, 2),
    ...shuffle(jobs.slice(top.length)).slice(0, past ? Math.floor(jobs.length * 0.8) : 478),
  ])
  const kinds = shuffle([
    ...Array<number>(399).fill(0),
    ...Array<number>(141).fill(1),
    ...Array<number>(67).fill(2),
  ])
  jobs.forEach((r, i) => {
    const kind = past ? sample([0, 0, 0, 1, 2]) : ([0, 1, 0][i] ?? kinds[i - 3])
    r.outcome = outcomes[kind]
    const month = 11 - Math.floor((i * 12) / jobs.length)
    r.month = Math.max(0, month - (random() < 0.45 ? 1 : 0))
    r.job = {
      company:
        ['Systems Limited · Lahore', 'Upwork Global Client', '10Pearls · Karachi'][i] ??
        (kind === 2
          ? 'Independent studio'
          : kind === 1
            ? 'Freelance client'
            : sample(companies) + ' · ' + r.city),
      title:
        ['Junior Cloud Engineer', 'Full-Stack MERN Developer', 'Associate UI/Graphic Designer'][i] ??
        titles[courses.indexOf(r.course)],
      salary: [95000, 110000, 70000][i] ?? (8 + Math.floor(random() * 23)) * 5000,
      month,
      order: i,
      verified: verified.has(r),
    }
  })
  shuffle(other).forEach((r, i) => {
    r.outcome = outcomes[past ? sample([3, 4, 5]) : i < 160 ? 3 : i < 222 ? 4 : 5]
  })
  const grads = roster.filter((r) => r.status === 'Graduated')
  const queue = past ? [] : roster.slice(6, 10)
  const candidates = shuffle(grads.filter((r) => !queue.includes(r) && !top.includes(r)))
  ;[
    ...top,
    ...candidates.splice(0, (past ? Math.floor(grads.length * 0.91) : 751) - top.length),
  ].forEach((r) => {
    r.checked = true
  })
  if (!past)
    [...queue, ...candidates.slice(0, 42)].forEach((r, i) => {
      r.days = [90, 30, 180, 90][i] ?? sample([30, 90, 180])
      r.due = i === 1 || i === 2 ? 'Due soon' : i < 16 ? 'Overdue' : i < 25 ? 'Due today' : 'Due soon'
    })
  return roster
}
