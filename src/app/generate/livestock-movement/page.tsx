// src/app/generate/livestock-movement/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { generateLivestockMovementPDF } from '@/lib/pdf-generator'
import { 
  Sparkles, 
  FileText, 
  Download,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Calendar,
  MapPin,
  Truck,
  Tag
} from 'lucide-react'

interface LivestockMovement {
  id: string
  movementDate: string
  species: string
  numberOfAnimals: string
  sourcePIC: string
  sourceProperty: string
  destinationPIC: string
  destinationProperty: string
  nlisDevices: string
  transporterName: string
  vehicleRegistration: string
  movementReason: string
  animalCategory: string
  healthDeclaration: string
  consignor: string
  consignee: string
}

export default function LivestockMovementPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [farmName, setFarmName] = useState('')
  const [farmPIC, setFarmPIC] = useState('')
  const [farmLocation, setFarmLocation] = useState('')
  const [operatorName, setOperatorName] = useState('')
  const [movements, setMovements] = useState<LivestockMovement[]>([])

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
        
        // Extract PIC from metadata if available
        const metadata = profile.farms.metadata as any
        setFarmPIC(metadata?.pic || 'PIC-XXXXX')

        // Mock data - in production, this would come from AI-analyzed documents
        const mockMovements: LivestockMovement[] = [
          {
            id: '1',
            movementDate: '2025-03-20',
            species: 'Cattle',
            numberOfAnimals: '25',
            sourcePIC: metadata?.pic || 'PIC-SA-12345',
            sourceProperty: profile.farms.name,
            destinationPIC: 'PIC-VIC-67890',
            destinationProperty: 'Smith Brothers Feedlot',
            nlisDevices: 'NLIS Tags: 982-000-123-456-001 to 025',
            transporterName: 'Outback Livestock Transport',
            vehicleRegistration: 'SA-1234-AB',
            movementReason: 'Sale to feedlot',
            animalCategory: 'Steers (18-24 months)',
            healthDeclaration: 'All animals are healthy and free from visible signs of disease. No recent contact with properties under quarantine. All animals vaccinated as per farm health plan.',
            consignor: profile.full_name || 'Farm Manager',
            consignee: 'John Smith (Smith Bros Feedlot)',
          },
        ]

        setMovements(mockMovements)
        
      } catch (error) {
        console.error('Error loading data:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [router])

  const updateMovement = (id: string, field: string, value: string) => {
    setMovements(prev => prev.map(mov => 
      mov.id === id ? { ...mov, [field]: value } : mov
    ))
  }

  const addMovement = () => {
    const newMovement: LivestockMovement = {
      id: Math.random().toString(36).substring(7),
      movementDate: new Date().toISOString().split('T')[0],
      species: 'Cattle',
      numberOfAnimals: '',
      sourcePIC: farmPIC,
      sourceProperty: farmName,
      destinationPIC: '',
      destinationProperty: '',
      nlisDevices: '',
      transporterName: '',
      vehicleRegistration: '',
      movementReason: '',
      animalCategory: '',
      healthDeclaration: '',
      consignor: operatorName,
      consignee: '',
    }
    setMovements(prev => [...prev, newMovement])
  }

  const removeMovement = (id: string) => {
    setMovements(prev => prev.filter(mov => mov.id !== id))
  }

  const handleExportPDF = () => {
    try {
      setGenerating(true)
      
      if (movements.length === 0) {
        alert('Please add at least one livestock movement before exporting.')
        setGenerating(false)
        return
      }
      
      const hasEmptyFields = movements.some(mov => 
        !mov.movementDate || !mov.species || !mov.numberOfAnimals || 
        !mov.destinationPIC || !mov.destinationProperty || !mov.movementReason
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
      
      generateLivestockMovementPDF(farmName, movements, {
        pic: farmPIC,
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
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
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
                  Generate Livestock Movement Record
                </h1>
                <p className="text-gray-600 mt-1">
                  NLIS compliance document for {farmName}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleExportPDF}
                disabled={generating}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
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
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-6 mb-8">
          <div className="flex items-start gap-4">
            <Sparkles className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                AI Pre-Filled Your Movement Records
              </h3>
              <p className="text-sm text-gray-700 mb-3">
                We've analyzed your uploaded documents and automatically filled in movement details,
                animal numbers, and property PICs. Just review the information, add health declarations,
                and export as a compliant NLIS PDF.
              </p>
              <div className="flex items-center gap-2 text-sm text-blue-700">
                <CheckCircle2 className="w-4 h-4" />
                <span>Saves you 20+ minutes per movement record</span>
              </div>
            </div>
          </div>
        </div>

        {/* Movement Records */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">Movement Records</h2>
            <button
              onClick={addMovement}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
            >
              + Add Movement
            </button>
          </div>

          <div className="divide-y divide-gray-200">
            {movements.map((movement, index) => (
              <div key={movement.id} className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Movement #{index + 1}
                  </h3>
                  <button
                    onClick={() => removeMovement(movement.id)}
                    className="text-red-600 hover:text-red-800 text-sm"
                  >
                    Remove
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Movement Date */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Movement Date *
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                      <input
                        type="date"
                        value={movement.movementDate}
                        onChange={(e) => updateMovement(movement.id, 'movementDate', e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  {/* Species */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Species *
                    </label>
                    <select
                      value={movement.species}
                      onChange={(e) => updateMovement(movement.id, 'species', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="Cattle">Cattle</option>
                      <option value="Sheep">Sheep</option>
                      <option value="Goats">Goats</option>
                      <option value="Pigs">Pigs</option>
                    </select>
                  </div>

                  {/* Number of Animals */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Number of Animals *
                    </label>
                    <input
                      type="number"
                      value={movement.numberOfAnimals}
                      onChange={(e) => updateMovement(movement.id, 'numberOfAnimals', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="25"
                    />
                  </div>

                  {/* Animal Category */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Animal Category
                    </label>
                    <input
                      type="text"
                      value={movement.animalCategory}
                      onChange={(e) => updateMovement(movement.id, 'animalCategory', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g., Steers (18-24 months)"
                    />
                  </div>

                  {/* Movement Reason */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Reason for Movement *
                    </label>
                    <select
                      value={movement.movementReason}
                      onChange={(e) => updateMovement(movement.id, 'movementReason', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Select reason...</option>
                      <option value="Sale">Sale</option>
                      <option value="Agistment">Agistment</option>
                      <option value="Slaughter">Direct to slaughter</option>
                      <option value="Exhibition">Exhibition/Show</option>
                      <option value="Breeding">Breeding purposes</option>
                      <option value="Pasture rotation">Pasture rotation</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  {/* Section Divider */}
                  <div className="md:col-span-2 border-t border-gray-200 pt-6 mt-2">
                    <h4 className="text-md font-semibold text-gray-900 mb-4">Source Property (From)</h4>
                  </div>

                  {/* Source Property */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Property Name
                    </label>
                    <input
                      type="text"
                      value={movement.sourceProperty}
                      onChange={(e) => updateMovement(movement.id, 'sourceProperty', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Your farm name"
                    />
                  </div>

                  {/* Source PIC */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      PIC (Property Identification Code) *
                    </label>
                    <input
                      type="text"
                      value={movement.sourcePIC}
                      onChange={(e) => updateMovement(movement.id, 'sourcePIC', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="PIC-SA-12345"
                    />
                  </div>

                  {/* Consignor */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Consignor (Person sending livestock)
                    </label>
                    <input
                      type="text"
                      value={movement.consignor}
                      onChange={(e) => updateMovement(movement.id, 'consignor', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Your name"
                    />
                  </div>

                  {/* Section Divider */}
                  <div className="md:col-span-2 border-t border-gray-200 pt-6 mt-2">
                    <h4 className="text-md font-semibold text-gray-900 mb-4">Destination Property (To)</h4>
                  </div>

                  {/* Destination Property */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Property Name *
                    </label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        value={movement.destinationProperty}
                        onChange={(e) => updateMovement(movement.id, 'destinationProperty', e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g., Smith Brothers Feedlot"
                      />
                    </div>
                  </div>

                  {/* Destination PIC */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      PIC (Property Identification Code) *
                    </label>
                    <input
                      type="text"
                      value={movement.destinationPIC}
                      onChange={(e) => updateMovement(movement.id, 'destinationPIC', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="PIC-VIC-67890"
                    />
                  </div>

                  {/* Consignee */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Consignee (Person receiving livestock)
                    </label>
                    <input
                      type="text"
                      value={movement.consignee}
                      onChange={(e) => updateMovement(movement.id, 'consignee', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Receiver's name"
                    />
                  </div>

                  {/* Section Divider */}
                  <div className="md:col-span-2 border-t border-gray-200 pt-6 mt-2">
                    <h4 className="text-md font-semibold text-gray-900 mb-4">Transport & Identification</h4>
                  </div>

                  {/* Transporter Name */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Transporter Name
                    </label>
                    <div className="relative">
                      <Truck className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        value={movement.transporterName}
                        onChange={(e) => updateMovement(movement.id, 'transporterName', e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g., Outback Livestock Transport"
                      />
                    </div>
                  </div>

                  {/* Vehicle Registration */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Vehicle Registration
                    </label>
                    <input
                      type="text"
                      value={movement.vehicleRegistration}
                      onChange={(e) => updateMovement(movement.id, 'vehicleRegistration', e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g., SA-1234-AB"
                    />
                  </div>

                  {/* NLIS Devices */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      NLIS Device Numbers / Ear Tags
                    </label>
                    <div className="relative">
                      <Tag className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                      <textarea
                        value={movement.nlisDevices}
                        onChange={(e) => updateMovement(movement.id, 'nlisDevices', e.target.value)}
                        rows={2}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="e.g., NLIS Tags: 982-000-123-456-001 to 025"
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      List individual tag numbers or provide range if applicable
                    </p>
                  </div>

                  {/* Health Declaration */}
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Health Declaration
                    </label>
                    <textarea
                      value={movement.healthDeclaration}
                      onChange={(e) => updateMovement(movement.id, 'healthDeclaration', e.target.value)}
                      rows={4}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g., All animals are healthy and free from visible signs of disease. No recent contact with properties under quarantine. All animals vaccinated as per farm health plan."
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Declare the health status of the animals being moved
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* NLIS Compliance Note */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-start gap-3">
            <FileText className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-900">
              <strong>NLIS Compliance Reminder:</strong> Under the National Livestock Identification 
              System (NLIS), all livestock movements must be recorded and reported to the NLIS database 
              within prescribed timeframes (7 days for cattle). Movement records must be retained for 
              a minimum of 7 years. Ensure all animals are properly tagged with approved NLIS devices 
              before movement.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}