import { format } from 'date-fns'
import {
  byId,
  capacity,
  classLabel,
  education,
  latest,
  modeList,
  ofKind,
  openBatch,
  today,
  trainingCities,
  type Fields,
  type School,
  type Task,
  type Kind,
} from './model'

export type Option = { value: string; label: string; keywords?: string }
export type Field = {
  key: string
  label: string
  type?: 'date' | 'checkbox' | 'textarea' | 'select' | 'picker' | 'number' | 'email' | 'tel'
  required?: boolean
  wide?: boolean
  options?: Option[]
  initial?: string
  hint?: string
  max?: number
}
export type Definition = {
  title: string
  summary: string
  button: string
  fields: Field[]
  danger?: boolean
  data?: Fields
}
const opts = (names: string[]) => names.map((value) => ({ label: value, value }))
const text = (key: string, label: string, required = true, props: Partial<Field> = {}): Field => ({
  key,
  label,
  required,
  ...props,
})
const pick = (
  key: string,
  label: string,
  list: string[] | Option[],
  initial = '',
  wide = false,
  required = true
): Field => ({
  key,
  label,
  type: 'select',
  options: typeof list[0] === 'string' ? opts(list as string[]) : (list as Option[]),
  initial,
  required,
  wide,
})
const date = (key: string, label: string, initial = ''): Field =>
  text(key, label, true, { type: 'date', initial })
const area = (key: string, label: string, hint = '', required = false): Field =>
  text(key, label, required, { type: 'textarea', wide: true, hint, max: 1200 })
const numeric = (key: string, label: string, initial = '', required = true): Field =>
  text(key, label, required, { type: 'number', initial })
const checkbox = (key: string, label: string, initial = 'yes'): Field => ({
  key,
  label,
  type: 'checkbox',
  initial,
  wide: true,
})
const contact = (required = true) => text('email', 'Email', required, { type: 'email' })
const phone = text('phone', 'Phone', true, { type: 'tel', hint: '+92 300 1234567' })
const city = pick('city', 'City', trainingCities)
export function defineForm(task: Task, s: School, year: string): Definition {
  const { type, id } = task
  const row = s.students.find((r) => r.id === id)
  const item = id ? byId(s, id) : undefined
  const when = today()
  const day = when.startsWith(year) ? when : year + '-01-15'
  const add = item ? 'Edit ' : 'Add '
  const members = (kind: Kind) =>
    ofKind(s, kind)
      .filter((i) => i.active === 'yes' || i.id === item?.[kind])
      .map((i) => ({ label: kind === 'courses' ? i.title : i.name, value: i.id }))
  const batchOptions = ofKind(s, 'batches')
    .filter((b) => openBatch(s, b))
    .map((b) => {
      const free = capacity(s, b).free
      return {
        label: classLabel(b, s) + ' · ' + (free > 0 ? free + ' open' : 'Full'),
        value: b.id,
        keywords: b.name + ' ' + b.centre,
      }
    })
    .sort((a, b) => a.label.localeCompare(b.label))
  const batch = (optional = false): Field => ({
    ...pick(
      'batchId',
      optional ? 'Optional Batch Enrollment' : 'Batch',
      batchOptions,
      task.batchId ?? '',
      !optional,
      !optional
    ),
    type: 'picker',
    hint: 'Find a batch by name, code or course',
  })
  const current = row ? latest(row) : undefined
  const person = row ? row.name + ' · ' + row.id : ''
  const progress = [
    numeric('attendance', 'Attendance (%)', String(current?.attendance ?? 0)),
    numeric('score', 'Final Score (0-100)', String(current?.score ?? ''), type === 'graduate'),
  ]
  switch (type) {
    case 'organizations':
      return {
        title: add + 'Organization',
        summary: 'Register a government, NGO, or internal training partner.',
        button: 'Save Organization',
        data: item,
        fields: [
          text('name', 'Organization Name'),
          text('code', 'Short Code'),
          pick('partner', 'Partner Type', ['Government', 'NGO', 'Internal'], 'Government'),
          text('agreement', 'Agreement Reference', false),
          text('person', 'Contact Person'),
          phone,
          { ...contact(), label: 'Official Email', wide: true },
          checkbox('active', 'Organization is Active (available for new batches and reports)'),
        ],
      }
    case 'courses':
      return {
        title: add + 'Course',
        summary: 'Define curriculum metadata, duration, and training hours.',
        button: 'Save Course',
        data: item,
        fields: [
          text('title', 'Course Title', true, { wide: true }),
          text('code', 'Course Code'),
          pick('category', 'Category', [
            'Software Engineering',
            'Data Science',
            'Cloud Computing',
            'Business',
            'Design',
            'Marketing',
            'Cybersecurity',
            'Technical Training',
            'Other',
          ]),
          numeric('weeks', 'Duration (Weeks)'),
          numeric('hours', 'Total Contact Hours'),
          area('description', 'Description', 'Skills, tools and learning objectives'),
          checkbox('active', 'Active Course (available for batch scheduling)'),
        ],
      }
    case 'instructors':
      return {
        title: add + 'Instructor',
        summary: 'Create an instructor profile for batch assignment and outcome tracking.',
        button: 'Save Instructor',
        data: item,
        fields: [
          text('name', 'Full Name'),
          text('qualification', 'Qualification'),
          text('specializations', 'Specializations', true, { wide: true }),
          city,
          pick(
            'employment',
            'Employment Type',
            ['Full-time', 'Part-time', 'Visiting', 'Contract'],
            'Full-time'
          ),
          phone,
          contact(),
          checkbox('active', 'Active Instructor'),
        ],
      }
    case 'batches':
      return {
        title: add + 'Batch',
        summary: 'Schedule a training cohort linked to a partner organization and instructor.',
        button: item ? 'Save Batch' : 'Create Batch',
        data: item,
        fields: [
          text('name', 'Batch Name'),
          text('code', 'Batch Code'),
          pick('organizations', 'Organization', members('organizations')),
          pick('courses', 'Course', members('courses')),
          pick('instructors', 'Instructor', members('instructors')),
          text('centre', 'Centre / City'),
          date('start', 'Start Date'),
          date('end', 'End Date'),
          numeric('seats', 'Seat Capacity', '35'),
          pick('mode', 'Training Mode', modeList, modeList[0]),
          pick(
            'status',
            'Batch Status',
            ['Scheduled', 'Running', 'Paused', 'Completed', 'Cancelled'],
            'Running',
            true
          ),
          area('notes', 'Batch Notes', 'Lab schedule, shift or partner instructions'),
        ],
      }
    case 'student':
      return {
        title: row ? 'Edit Student' : 'Add Student',
        summary: row ? person : 'Register a new student and optionally assign to an active batch.',
        button: 'Save Student',
        data: row
          ? { ...row.contact, name: row.name, cnic: row.cnic, phone: row.phone, city: row.city }
          : undefined,
        fields: [
          text('name', 'Full Name'),
          text('guardian', 'Father / Guardian Name', false),
          text('cnic', 'CNIC', true, { hint: '35202-1234567-1', max: 15 }),
          phone,
          text('whatsapp', 'WhatsApp', false, { type: 'tel' }),
          contact(false),
          city,
          pick('education', 'Education', education, '', false, false),
          date('registered', 'Registration Date', day),
          ...(row ? [] : [batch(true)]),
          area('notes', 'Notes', 'Scholarship eligibility, guardian contact, or special notes'),
        ],
      }
    case 'archive':
    case 'restore': {
      const count = task.ids?.length ?? 1
      const target = row?.name ?? count + ' selected student' + (count === 1 ? '' : 's')
      const archive = type === 'archive'
      return {
        title: archive ? 'Archive students' : 'Restore students',
        summary: archive
          ? 'Archive ' +
            target +
            '? This removes them from dashboard counts and releases their seats. History stays available in Archived.'
          : 'Restore ' + target + ' to active records? Any required seats will be checked first.',
        button: archive ? 'Archive' : 'Restore',
        danger: archive,
        fields: [],
      }
    }
    case 'availability':
      return {
        title: row?.unavailable ? 'Mark Available' : 'Mark Unavailable',
        summary: row?.unavailable
          ? 'Include ' + row.name + ' in pending checks again?'
          : 'Pause follow-up reminders for ' + row?.name + '? Their training history will stay intact.',
        button: row?.unavailable ? 'Mark Available' : 'Mark Unavailable',
        fields: [],
      }
    case 'enroll':
    case 'transfer': {
      const transfer = type === 'transfer'
      const candidates = s.students
        .filter((r) => !r.archived && ['Registered', 'Dropped'].includes(r.status))
        .map((r) => ({ value: r.id, label: r.name + ' · ' + r.id, keywords: r.cnic + ' ' + r.phone }))
      const student: Field = {
        ...pick('studentId', 'Student', candidates, '', true),
        type: 'picker',
        hint: 'Find a registered or dropped student',
      }
      return {
        title: transfer ? 'Transfer Student' : task.ids ? 'Enroll Students' : 'Enroll Student',
        summary: task.ids
          ? task.ids.length + ' selected students. All must fit in the batch.'
          : person || 'Choose an unassigned or dropped student and an active batch.',
        button: transfer ? 'Transfer Student' : 'Save Enrollment',
        fields: [
          ...(row || task.ids ? [] : [student]),
          { ...batch(), wide: true },
          { ...date('date', transfer ? 'Transfer Date' : 'Enrollment Date', day), wide: true },
        ],
      }
    }
    case 'progress':
      return { title: 'Update Progress', summary: person, button: 'Save Progress', fields: progress }
    case 'graduate':
      return {
        title: 'Graduate Student',
        summary: person + '. Saving issues a unique certificate and closes this enrollment.',
        button: 'Graduate Student',
        fields: [...progress, { ...date('date', 'Graduation Date', when), wide: true }],
      }
    case 'drop':
      return {
        title: 'Record Dropout',
        summary: person + '. This closes the enrollment and releases the seat.',
        button: 'Record Dropout',
        danger: true,
        fields: [
          { ...date('date', 'Dropout Date', when), wide: true },
          area('reason', 'Dropout Reason', 'Explain why the student left', true),
        ],
      }
    case 'placement':
      return {
        title: 'Add Placement',
        summary: person,
        button: 'Save Placement',
        fields: [
          pick('type', 'Placement Type', ['Formal job', 'Freelance', 'Self-employed'], 'Formal job'),
          text('company', 'Company / Client'),
          text('title', 'Job Title / Role'),
          text('location', 'City', true, { initial: row?.city }),
          pick('mode', 'Work Mode', ['On-site', 'Hybrid', 'Remote'], 'On-site'),
          numeric('salary', 'Monthly Salary (PKR)'),
          date('date', 'Start Date', when),
          pick('relevance', 'Course Relevance', ['In field', 'Related', 'Outside field'], 'In field'),
          pick(
            'source',
            'Placement Source',
            ['Company referral', 'Own effort', 'Job fair', 'Training partner', 'Other'],
            'Own effort',
            true
          ),
          checkbox('verified', 'Mark as Verified (offer letter or contract checked)', 'no'),
        ],
      }
    case 'check':
      return {
        title: 'Log Follow-up',
        summary: person + ' · ' + format(new Date(), 'dd MMM yyyy') + '. This saves a local note only.',
        button: 'Save Follow-up',
        fields: [
          pick('days', 'Retention Check', ['30', '90', '180'], String(row?.days ?? 30)),
          pick('method', 'Contact Method', ['Call', 'WhatsApp', 'Email', 'Visit'], 'Call'),
          pick(
            'outcome',
            'Outcome',
            ['Completed', 'Retained', 'Seeking', 'Higher study', 'No response'],
            'Completed',
            true
          ),
          area('note', 'Outcome Notes', 'What did the graduate confirm?', true),
        ],
      }
  }
}
