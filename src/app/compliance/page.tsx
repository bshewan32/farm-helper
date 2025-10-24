// src/app/compliance/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  FileText, 
  Calendar,
  TrendingUp,
  Loader2,
  ArrowRight
} from 'lucide-react'

interface Farm {
  id: string
  name: string
  location: string
  farm_type: string
  metadata?: any
}

interface ComplianceItem {
  id: string
  name: string
  description: string
  status: 'compliant' | 'missing' | 'expiring' | 'unknown'
  category: string
  dueDate?: string
  requiredFor: string[]
  canGenerate: boolean
}

// Mock regulation database - in production, this would come from a database
const getApplicableRegulations = (farm: Farm): ComplianceItem[] => {
  const regulations: ComplianceItem[] = []
  
  // Base regulations for all farms
  regulations.push({
    id: 'property-risk',
    name: 'Property Risk Assessment',
    description: 'Assessment of biosecurity and environmental risks on your property',
    status: 'missing',
    category: 'Biosecurity',
    requiredFor: ['All farms in Australia'],
    canGenerate: true,
  })

  // Livestock-specific regulations
  if (farm.farm_type === 'livestock' || farm.farm_type === 'grazing' || farm.farm_type === 'mixed') {
    regulations.push({
      id: 'nlis',
      name: 'NLIS Registration',
      description: 'National Livestock Identification System registration and compliance',
      status: 'unknown',
      category: 'Livestock ID',
      requiredFor: ['All livestock operations'],
      canGenerate: false,
    })
    
    regulations.push({
      id: 'livestock-movement',
      name: 'Livestock Movement Records',
      description: 'Documentation of all livestock movements on and off property',
      status: 'missing',
      category: 'Record Keeping',
      requiredFor: ['Sheep', 'Cattle', 'Goats'],
      canGenerate: true,
    })
    
    regulations.push({
      id: 'animal-welfare',
      name: 'Animal Welfare Standards',
      description: 'Compliance with state animal welfare codes of practice',
      status: 'unknown',
      category: 'Animal Welfare',
      requiredFor: ['All livestock operations'],
      canGenerate: false,
    })
  }

  // Chemical use regulations
  regulations.push({
    id: 'chemical-usage',
    name: 'AgVet Chemical Records',
    description: 'Records of all agricultural and veterinary chemical use',
    status: 'missing',
    category: 'Chemical Use',
    requiredFor: ['All farms using chemicals'],
    canGenerate: true,
  })

  // Food safety (if processing or retail)
  if (farm.farm_type === 'processing' || farm.farm_type === 'retail') {
    regulations.push({
      id: 'food-safety',
      name: 'Food Safety Program',
      description: 'HACCP or equivalent food safety management system',
      status: 'missing',
      category: 'Food Safety',
      requiredFor: ['Processing', 'Direct retail sales'],
      canGenerate: true,
    })
  }

  // Organic certification (if applicable - would check farm metadata)
  const hasOrganic = farm.metadata?.currentCertifications?.includes('organic')
  if (hasOrganic) {
    regulations.push({
      id: 'organic-cert',
      name: 'Organic Certification',
      description: 'Certified organic status and annual audit compliance',
      status: 'expiring',
      category: 'Certification',
      dueDate: '2025-06-15',
      requiredFor: ['Organic operations'],
      canGenerate: false,
    })
  }

  return regulations
}

export default function CompliancePage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [farm, setFarm] = useState<Farm | null>(null)
  const [regulations, setRegulations] = useState<ComplianceItem[]>([])

  useEffect(() => {
    const loadComplianceData = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        
        if (!user) {
          router.push('/login')
          return
        }

        // Get farm data
        const { data: profile } = await supabase
          .from('user_profiles')
          .select('*, farms(*)')
          .eq('id', user.id)
          .single()

        if (!profile?.farms) {
          router.push('/farm-setup')
          return
        }

        setFarm(profile.farms)
        
        // Get applicable regulations based on farm profile
        const applicableRegs = getApplicableRegulations(profile.farms)
        setRegulations(applicableRegs)
        
      } catch (error) {
        console.error('Error loading compliance data:', error)
      } finally {
        setLoading(false)
      }
    }

    loadComplianceData()
  }, [router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 border-b-2 text-green-600 mx-auto animate-spin" />
          <p className="mt-2 text-gray-600">Analyzing your compliance requirements...</p>
        </div>
      </div>
    )
  }

  if (!farm) return null

  const compliantCount = regulations.filter(r => r.status === 'compliant').length
  const missingCount = regulations.filter(r => r.status === 'missing').length
  const expiringCount = regulations.filter(r => r.status === 'expiring').length
  const totalCount = regulations.length

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'compliant':
        return <CheckCircle2 className="w-5 h-5 text-green-600" />
      case 'expiring':
        return <AlertTriangle className="w-5 h-5 text-yellow-600" />
      case 'missing':
        return <XCircle className="w-5 h-5 text-red-600" />
      default:
        return <FileText className="w-5 h-5 text-gray-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'compliant':
        return 'bg-green-50 border-green-200 text-green-900'
      case 'expiring':
        return 'bg-yellow-50 border-yellow-200 text-yellow-900'
      case 'missing':
        return 'bg-red-50 border-red-200 text-red-900'
      default:
        return 'bg-gray-50 border-gray-200 text-gray-900'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{farm.name}</h1>
              <p className="text-gray-600 mt-1">Compliance Analysis</p>
            </div>
            <button
              onClick={() => router.push('/dashboard')}
              className="px-4 py-2 text-gray-700 hover:text-gray-900"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Requirements</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{totalCount}</p>
              </div>
              <FileText className="w-8 h-8 text-gray-400" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Compliant</p>
                <p className="text-3xl font-bold text-green-600 mt-1">{compliantCount}</p>
              </div>
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Missing</p>
                <p className="text-3xl font-bold text-red-600 mt-1">{missingCount}</p>
              </div>
              <XCircle className="w-8 h-8 text-red-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Expiring Soon</p>
                <p className="text-3xl font-bold text-yellow-600 mt-1">{expiringCount}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-yellow-600" />
            </div>
          </div>
        </div>

        {/* Intelligence Alert */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
          <div className="flex items-start gap-4">
            <TrendingUp className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
            <div className="flex-1">
              <h3 className="font-semibold text-blue-900 mb-2">
                Compliance Analysis for {farm.name}
              </h3>
              <p className="text-blue-800 text-sm mb-3">
                Based on your {farm.farm_type} farm in {farm.location}, we've identified {totalCount} applicable 
                regulations. You're missing {missingCount} required documents, and {expiringCount} items are expiring soon.
              </p>
              <p className="text-blue-800 text-sm font-medium">
                ✨ Good news: We can automatically generate {regulations.filter(r => r.canGenerate && r.status === 'missing').length} of 
                your missing documents using AI assistance!
              </p>
            </div>
          </div>
        </div>

        {/* Regulations List */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-bold text-gray-900">Your Compliance Requirements</h2>
          </div>
          
          <div className="divide-y divide-gray-200">
            {regulations.map((regulation) => (
              <div key={regulation.id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 mt-1">
                    {getStatusIcon(regulation.status)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          {regulation.name}
                        </h3>
                        <p className="text-sm text-gray-600 mt-1">
                          {regulation.description}
                        </p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(regulation.status)}`}>
                        {regulation.status.charAt(0).toUpperCase() + regulation.status.slice(1)}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-sm text-gray-600 mt-3">
                      <span className="flex items-center gap-1">
                        <FileText className="w-4 h-4" />
                        {regulation.category}
                      </span>
                      {regulation.dueDate && (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          Due: {new Date(regulation.dueDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 text-xs text-gray-500">
                      Required for: {regulation.requiredFor.join(', ')}
                    </div>

                    {/* Action buttons */}
                    {regulation.status === 'missing' && regulation.canGenerate && (
                      <div className="mt-4">
                        <button className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium">
                          Generate Document with AI
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {regulation.status === 'missing' && !regulation.canGenerate && (
                      <div className="mt-4">
                        <button className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm font-medium">
                          Upload Document
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {regulation.status === 'expiring' && (
                      <div className="mt-4">
                        <button className="flex items-center gap-2 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors text-sm font-medium">
                          Renew Now
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Next Steps */}
        <div className="mt-8 bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Recommended Next Steps</h3>
          <ol className="space-y-3">
            {missingCount > 0 && (
              <li className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                  1
                </span>
                <p className="text-gray-700">
                  Generate your missing documents using our AI assistant - start with high-priority items like 
                  Property Risk Assessment and Chemical Usage Records
                </p>
              </li>
            )}
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                2
              </span>
              <p className="text-gray-700">
                Upload existing documents you have on file so we can track expiry dates and renewals
              </p>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                3
              </span>
              <p className="text-gray-700">
                Set up calendar reminders for upcoming renewals and compliance deadlines
              </p>
            </li>
          </ol>
        </div>
      </div>
    </div>
  )
}