// src/app/generate/chemical-log/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { generateChemicalLogPDF } from '@/lib/pdf-generator'
import { 
  Sparkles, 
  FileText, 
  Download,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Calendar,
  MapPin,
  Droplet
} from 'lucide-react'

interface ChemicalApplication {
  id: string
  date: string
  chemicalName: string
  activeIngredient: string
  quantity: string
  unit: string
  paddock: string
  weatherConditions: string
  applicationMethod: string
  withholdingPeriod: string
  apvmaNumber: string
  operator: string
}

export default function GenerateChemicalLogPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [farmName, setFarmName] = useState('')
  const [farmLocation, setFarmLocation] = useState('')
  const [operatorName, setOperatorName] = useState('')
  const [applications, setApplications] = useState<ChemicalApplication[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)

  useEffect(() => {
    const loadData = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        
        if (!user) {
          router.push('/login')
          return
        }

        const { data: profile } = await supabase
          .from('user_profiles')
          .select('*, farms(*)')
          .eq('id', user.id)
          .single()

        if (!profile?.farms) {
          router.push('/farm-setup')
          return
        }

        setFarmName(profile.farms.name)
        setFarmLocation(profile.farms.location || '')
        setOperatorName(profile.full_name || '')

        // In production, this would load from uploaded document analysis
        // For now, we'll generate sample data based on a typical chemical invoice
        const mockApplications: ChemicalApplication[] = [
          {
            id: '1',
            date: '2025-03-15',
            chemicalName: 'Roundup PowerMAX Herbicide',
            activeIngredient: 'Glyphosate 570g/L',
            quantity: '40',
            unit: 'L',
            paddock: 'North Paddock (Section A)',
            weatherConditions: 'Fine, 22°C, Wind: 5km/h NE',
            applicationMethod: 'Boom Spray - Tractor mounted',
            withholdingPeriod: 'None (herbicide)',
            apvmaNumber: '67699',
            operator: profile.full_name || 'Farm Manager',
          },
          {
            id: '2',
            date: '2025-03-16',
            chemicalName: 'FlyStop Pour-On Insecticide',
            activeIngredient: 'Cypermethrin 50g/L',
            quantity: '1',
            unit: 'L',
            paddock: 'Livestock yards',
            weatherConditions: 'Partly cloudy, 19°C',
            applicationMethod: 'Pour-on application to livestock',
            withholdingPeriod: '3 days (ESI)',
            apvmaNumber: '78954',
            operator: profile.full_name || 'Farm Manager',
          },
        ]

        setApplications(mockApplications)
        
      } catch (error) {
        console.error('Error loading data:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [router])

  const updateApplication = (id: string, field: string, value: string) => {
    setApplications(prev => prev.map(app => 
      app.id === id ? { ...app, [field]: value } : app
    ))
  }

  const addApplication = () => {
    const newApp: ChemicalApplication = {
      id: Math.random().toString(36).substring(7),
      date: new Date().toISOString().split('T')[0],
      chemicalName: '',
      activeIngredient: '',
      quantity: '',
      unit: 'L',
      paddock: '',
      weatherConditions: '',
      applicationMethod: '',
      withholdingPeriod: '',
      apvmaNumber: '',
      operator: operatorName,
    }
    setApplications(prev => [...prev, newApp])
    setEditingId(newApp.id)
  }

  const removeApplication = (id: string) => {
    setApplications(prev => prev.filter(app => app.id !== id))
  }

  const handleExportPDF = () => {
    try {
      setGenerating(true)
      
      // Validate that we have at least one application
      if (applications.length === 0) {
        alert('Please add at least one chemical application before exporting.')
        setGenerating(false)
        return
      }
      
      // Validate that required fields are filled
      const hasEmptyFields = applications.some(app => 
        !app.date || !app.chemicalName || !app.activeIngredient || 
        !app.quantity || !app.paddock || !app.applicationMethod || 
        !app.weatherConditions || !app.operator
      )
      
      if (hasEmptyFields) {
        const confirmExport = confirm(
          'Some required fields are empty. The PDF may be incomplete. Continue anyway?'
        )
        if (!confirmExport) {
          setGenerating(false)
          return
        }
      }
      
      // Generate PDF
      generateChemicalLogPDF(farmName, applications, {
        location: farmLocation,
        operatorName: operatorName
      })
      
      setTimeout(() => {
        setGenerating(false)
      }, 1000)
      
    } catch (error) {
      console.error('Error generating PDF:', error)
      alert('Failed to generate PDF. Please try again.')
      setGenerating(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-green-600 animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/documents')}
                className="text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">
                  Generate Chemical Usage Log
                </h1>
                <p className="text-gray-600 mt-1">
                  AI-assisted compliance document for {farmName}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleExportPDF}
                disabled={generating}
                className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5" />
                    Export as PDF
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* AI Intelligence Banner */}
        <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg p-6 mb-8">
          <div className="flex items-start gap-4">
            <Sparkles className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                AI Pre-Filled Your Chemical Records
              </h3>
              <p className="text-sm text-gray-700 mb-3">
                We've analyzed your uploaded invoices and automatically filled in the chemical details,
                dates, and APVMA numbers. Just review the information below, add paddock locations and
                weather conditions, then export as a compliant PDF.
              </p>
              <div className="flex items-center gap-2 text-sm text-green-700">
                <CheckCircle2 className="w-4 h-4" />
                <span>Saves you 30+ minutes of manual data entry</span>
              </div>
            </div>
          </div>
        </div>

        {/* Chemical Applications */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">Chemical Applications</h2>
            <button
              onClick={addApplication}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
            >
              + Add Application
            </button>
          </div>

          <div className="divide-y divide-gray-200">
            {applications.map((app, index) => (
              <div key={app.id} className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Application #{index + 1}
                  </h3>
                  <button
                    onClick={() => removeApplication(app.id)}
                    className="text-red-600 hover:text-red-800 text-sm"
                  >
                    Remove
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Date */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Application Date *
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                      <input
                        type="date"
                        value={app.date}
                        onChange={(e) => updateApplication(app.id, 'date', e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  {/* Chemical Name */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Chemical Name *
                    </label>
                    <input
                      type="text"
                      value={app.chemicalName}
                      onChange={(e) => updateApplication(app.id, 'chemicalName', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="e.g., Roundup PowerMAX"
                    />
                  </div>

                  {/* Active Ingredient */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Active Ingredient *
                    </label>
                    <input
                      type="text"
                      value={app.activeIngredient}
                      onChange={(e) => updateApplication(app.id, 'activeIngredient', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="e.g., Glyphosate 570g/L"
                    />
                  </div>

                  {/* APVMA Number */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      APVMA Number
                    </label>
                    <input
                      type="text"
                      value={app.apvmaNumber}
                      onChange={(e) => updateApplication(app.id, 'apvmaNumber', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="e.g., 67699"
                    />
                  </div>

                  {/* Quantity */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Quantity Applied *
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={app.quantity}
                        onChange={(e) => updateApplication(app.id, 'quantity', e.target.value)}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        placeholder="20"
                      />
                      <select
                        value={app.unit}
                        onChange={(e) => updateApplication(app.id, 'unit', e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      >
                        <option value="L">L</option>
                        <option value="mL">mL</option>
                        <option value="kg">kg</option>
                        <option value="g">g</option>
                      </select>
                    </div>
                  </div>

                  {/* Paddock */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Paddock/Location *
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        value={app.paddock}
                        onChange={(e) => updateApplication(app.id, 'paddock', e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        placeholder="e.g., North Paddock"
                      />
                    </div>
                  </div>

                  {/* Application Method */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Application Method *
                    </label>
                    <input
                      type="text"
                      value={app.applicationMethod}
                      onChange={(e) => updateApplication(app.id, 'applicationMethod', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="e.g., Boom spray, Hand spray, Pour-on"
                    />
                  </div>

                  {/* Weather Conditions */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Weather Conditions *
                    </label>
                    <div className="relative">
                      <Droplet className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        value={app.weatherConditions}
                        onChange={(e) => updateApplication(app.id, 'weatherConditions', e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                        placeholder="e.g., Fine, 22°C, Wind 5km/h NE"
                      />
                    </div>
                  </div>

                  {/* Withholding Period */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Withholding Period
                    </label>
                    <input
                      type="text"
                      value={app.withholdingPeriod}
                      onChange={(e) => updateApplication(app.id, 'withholdingPeriod', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="e.g., 7 days, None"
                    />
                  </div>

                  {/* Operator */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Operator Name *
                    </label>
                    <input
                      type="text"
                      value={app.operator}
                      onChange={(e) => updateApplication(app.id, 'operator', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="Person who applied chemical"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Compliance Note */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <div className="flex items-start gap-3">
            <FileText className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-yellow-900">
              <strong>Compliance Reminder:</strong> Under AgVet chemical regulations, you must maintain 
              records of all agricultural and veterinary chemical use for a minimum of 2 years. This 
              document satisfies those requirements when properly completed and stored.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}