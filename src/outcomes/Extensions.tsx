import { lazy } from 'react'
import { useDashboard } from '@/lib/dashboard'
import { PlacementBoard, FollowUps } from './Boards'
import './outcomes.css'
const Reports = lazy(() => import('./Reports'))
const Importer = lazy(() => import('./Importer'))
const Settings = lazy(() => import('@/system/Settings'))
const Users = lazy(() => import('@/system/Users'))
export default function Extensions({ page }: { page: string }) {
  const { canLog, role, masked } = useDashboard()
  switch (page) {
    case 'placements':
      return <PlacementBoard />
    case 'follow-ups':
      return <FollowUps />
    case 'reports':
      return <Reports />
    case 'settings':
      return <Settings />
    case 'users':
      return role === 'Admin' && !masked ? <Users /> : null
    case 'import':
      return canLog ? <Importer /> : null
  }
}
