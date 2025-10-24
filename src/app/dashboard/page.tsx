// src/app/dashboard/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Farm, UserProfile } from '@/lib/types'
import { User } from '@supabase/supabase-js'
import { 
  FileText, 
  CheckSquare, 
  Calendar, 
  Settings, 
  LogOut,
  Plus,
  AlertTriangle,
  MapPin,
  User as UserIcon
} from 'lucide-react'

interface DashboardData {
  farm: Farm
  profile: UserProfile
  documentCount: number
  complianceCount: number
  upcomingDeadlines: number
}

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
      
      if (!user) {
        router.push('/login')
        return
      }

      await loadDashboardData(user.id)
    }

    getUser()
  }, [router])

  const loadDashboardData = async (userId: string) => {
    try {
      // Get user profile and farm data
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('*, farms(*)')
        .eq('id', userId)
        .single()

      if (profileError) throw profileError

      if (!profile?.farms) {
        router.push('/farm-setup')
        return
      }

      const farm = profile.farms

      // Get counts for dashboard cards
      const [documentsResult, complianceResult] = await Promise.all([
        supabase
          .from('documents')
          .select('id', { count: 'exact' })
          .eq('farm_id', farm.id),
        supabase
          .from('compliance_items')
          .select('id', { count: 'exact' })
          .eq('farm_id', farm.id)
      ])

      // Count upcoming deadlines (next 30 days)
      const thirtyDaysFromNow = new Date()
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)
      
      const { count: upcomingCount } = await supabase
        .from('compliance_items')
        .select('id', { count: 'exact' })
        .eq('farm_id', farm.id)
        .lte('due_date', thirtyDaysFromNow.toISOString())
        .eq('status', 'pending')

      setData({
        farm,
        profile,
        documentCount: documentsResult.count || 0,
        complianceCount: complianceResult.count || 0,
        upcomingDeadlines: upcomingCount || 0,
      })
    } catch (error) {
      console.error('Error loading dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  if (!data || !user) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{data.farm.name}</h1>
              <div className="flex items-center text-sm text-gray-600 mt-1">
                <MapPin className="h-4 w-4 mr-1" />
                {data.farm.location}
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <div className="flex items-center text-sm text-gray-700">
                <UserIcon className="h-4 w-4 mr-1" />
                {data.profile.full_name}
              </div>
              <button
                onClick={handleSignOut}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto p-4">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow-sm border p-6 text-center">
            <FileText className="h-8 w-8 text-blue-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-gray-900">{data.documentCount}</p>
            <p className="text-sm text-gray-600">Documents</p>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border p-6 text-center">
            <CheckSquare className="h-8 w-8 text-green-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-gray-900">{data.complianceCount}</p>
            <p className="text-sm text-gray-600">Compliance Items</p>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border p-6 text-center">
            <Calendar className="h-8 w-8 text-orange-600 mx-auto mb-2" />
            <p className="text-2xl font-bold text-gray-900">{data.upcomingDeadlines}</p>
            <p className="text-sm text-gray-600">Upcoming Deadlines</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={() => router.push('/documents')}
              className="bg-white rounded-lg shadow-sm border p-6 text-left hover:shadow-md transition-shadow"
            >
              <div className="flex items-center">
                <FileText className="h-6 w-6 text-blue-600 mr-3" />
                <div>
                  <h3 className="font-medium text-gray-900">Manage Documents</h3>
                  <p className="text-sm text-gray-600 mt-1">Upload and organize compliance documents</p>
                </div>
              </div>
            </button>

            <button
              onClick={() => router.push('/compliance')}
              className="bg-white rounded-lg shadow-sm border p-6 text-left hover:shadow-md transition-shadow"
            >
              <div className="flex items-center">
                <CheckSquare className="h-6 w-6 text-green-600 mr-3" />
                <div>
                  <h3 className="font-medium text-gray-900">Compliance Tracking</h3>
                  <p className="text-sm text-gray-600 mt-1">Track requirements and deadlines</p>
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Alerts Section */}
        {data.upcomingDeadlines > 0 && (
          <div className="mb-8">
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
              <div className="flex items-center">
                <AlertTriangle className="h-5 w-5 text-orange-600 mr-2" />
                <div>
                  <h3 className="font-medium text-orange-900">Upcoming Deadlines</h3>
                  <p className="text-sm text-orange-700 mt-1">
                    You have {data.upcomingDeadlines} compliance items due in the next 30 days.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Getting Started (show if no data) */}
        {data.documentCount === 0 && data.complianceCount === 0 && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
            <h3 className="font-medium text-green-900 mb-2">Welcome to Farm Compliance!</h3>
            <p className="text-green-700 mb-4">
              Get started by uploading your first document or setting up compliance tracking.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <button
                onClick={() => router.push('/documents')}
                className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 font-medium"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Documents
              </button>
              <button
                onClick={() => router.push('/compliance')}
                className="inline-flex items-center px-4 py-2 bg-white text-green-700 border border-green-600 rounded-md hover:bg-green-50 font-medium"
              >
                <CheckSquare className="h-4 w-4 mr-2" />
                Setup Compliance
              </button>
            </div>
          </div>
        )}

        {/* Farm Details Card */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="font-medium text-gray-900 mb-4">Farm Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Farm Type:</span>
              <span className="ml-2 capitalize font-medium text-gray-900">
                {data.farm.farm_type}
              </span>
            </div>
            <div>
              <span className="text-gray-600">Owner:</span>
              <span className="ml-2 font-medium text-gray-900">
                {data.profile.full_name}
              </span>
            </div>
            <div>
              <span className="text-gray-600">Location:</span>
              <span className="ml-2 font-medium text-gray-900">
                {data.farm.location}
              </span>
            </div>
            <div>
              <span className="text-gray-600">Member Since:</span>
              <span className="ml-2 font-medium text-gray-900">
                {new Date(data.farm.created_at).toLocaleDateString()}
              </span>
            </div>
          </div>
          
          <div className="mt-4 pt-4 border-t">
            <button
              onClick={() => router.push('/settings')}
              className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900"
            >
              <Settings className="h-4 w-4 mr-1" />
              Update farm details
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}