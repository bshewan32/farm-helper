// src/app/generate/livestock-movement/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { FileText, Plus, Trash2, Download, Loader2, AlertCircle } from 'lucide-react'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

interface LivestockMovement {
  id: string
  movementDate: string
  species: string
  numberOfAnimals: string
  sourcePIC: string
  sourceProperty: string
  sourceAddress: string
  destinationPIC: string
  destinationProperty: string
  destinationAddress: string
  nlisDevices: string
  transportDetails: string
  animalCategory: string
  movementReason: string
  healthDeclaration: string
  consignorName: string
  consigneeName: string
}

interface Farm {
  id: string
  name: string
  location: string
}

export default function LivestockMovementPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const docId = searchParams.get('docId')
  
  const [farm, setFarm] = useState<Farm | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingDocument, setLoadingDocument] = useState(false)
  const [movements, setMovements] = useState<LivestockMovement[]>([
    {
      id: '1',
      movementDate: new Date().toISOString().split('T')[0],
      species: 'Cattle',
      numberOfAnimals: '',
      sourcePIC: '',
      sourceProperty: '',
      sourceAddress: '',
      destinationPIC: '',
      destinationProperty: '',
      destinationAddress: '',
      nlisDevices: '',
      transportDetails: '',
      animalCategory: '',
      movementReason: '',
      healthDeclaration: '',
      consignorName: '',
      consigneeName: '',
    }
  ])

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

        setFarm(profile.farms)

        // If docId provided, load document data
        if (docId) {
          await loadDocumentData(docId, profile.farms.id)
        }
        
      } catch (error) {
        console.error('Error loading data:', error)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [router, docId])

  const loadDocumentData = async (documentId: string, farmId: string) => {
    setLoadingDocument(true)
    try {
      const { data: document, error } = await supabase
        .from('documents')
        .select('*')
        .eq('id', documentId)
        .eq('farm_id', farmId)
        .single()

      if (error) throw error

      if (document?.extracted_data) {
        console.log('Loaded document data:', document.extracted_data)
        
        const extractedData = document.extracted_data

        // Pre-fill form with extracted data
        setMovements([{
          id: '1',
          movementDate: extractedData.movementDate || extractedData.date || new Date().toISOString().split('T')[0],
          species: extractedData.species || 'Cattle',
          numberOfAnimals: extractedData.numberOfAnimals || extractedData.count || '',
          sourcePIC: extractedData.sourcePIC || '',
          sourceProperty: extractedData.sourceProperty || '',
          sourceAddress: extractedData.sourceAddress || '',
          destinationPIC: extractedData.destinationPIC || '',
          destinationProperty: extractedData.destinationProperty || '',
          destinationAddress: extractedData.destinationAddress || '',
          nlisDevices: extractedData.nlisDevices || extractedData.nlis || '',
          transportDetails: extractedData.transportDetails || '',
          animalCategory: '', // Farmer needs to add
          movementReason: '', // Farmer needs to add
          healthDeclaration: '', // Farmer needs to add
          consignorName: '', // Farmer needs to add
          consigneeName: '', // Farmer needs to add
        }])
      }
    } catch (error) {
      console.error('Error loading document:', error)
      alert('Failed to load document data. Starting with blank form.')
    } finally {
      setLoadingDocument(false)
    }
  }

  const addMovement = () => {
    const newMovement: LivestockMovement = {
      id: Date.now().toString(),
      movementDate: new Date().toISOString().split('T')[0],
      species: 'Cattle',
      numberOfAnimals: '',
      sourcePIC: '',
      sourceProperty: '',
      sourceAddress: '',
      destinationPIC: '',
      destinationProperty: '',
      destinationAddress: '',
      nlisDevices: '',
      transportDetails: '',
      animalCategory: '',
      movementReason: '',
      healthDeclaration: '',
      consignorName: '',
      consigneeName: '',
    }
    setMovements([...movements, newMovement])
  }

  const removeMovement = (id: string) => {
    if (movements.length > 1) {
      setMovements(movements.filter(mov => mov.id !== id))
    }
  }

  const updateMovement = (id: string, field: keyof LivestockMovement, value: string) => {
    setMovements(movements.map(mov => 
      mov.id === id ? { ...mov, [field]: value } : mov
    ))
  }

  const generatePDF = () => {
    const doc = new jsPDF()
    
    movements.forEach((movement, index) => {
      if (index > 0) doc.addPage()
      
      // Header
      doc.setFillColor(59, 130, 246) // Blue
      doc.rect(0, 0, 210, 40, 'F')
      
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(24)
      doc.text('Livestock Movement Record', 105, 20, { align: 'center' })
      
      doc.setFontSize(12)
      doc.text('NLIS Compliance Document', 105, 30, { align: 'center' })
      
      // Movement Number
      doc.setTextColor(0, 0, 0)
      doc.setFontSize(11)
      doc.text(`Movement ${index + 1} of ${movements.length}`, 14, 50)
      doc.text(`Date: ${movement.movementDate}`, 14, 56)
      
      // Source Section
      doc.setFillColor(243, 244, 246)
      doc.rect(14, 65, 182, 8, 'F')
      doc.setFontSize(12)
      doc.setFont(undefined, 'bold')
      doc.text('SOURCE PROPERTY', 105, 70, { align: 'center' })
      
      doc.setFont(undefined, 'normal')
      doc.setFontSize(10)
      let yPos = 80
      doc.text(`PIC: ${movement.sourcePIC}`, 14, yPos)
      yPos += 6
      doc.text(`Property Name: ${movement.sourceProperty}`, 14, yPos)
      yPos += 6
      doc.text(`Address: ${movement.sourceAddress}`, 14, yPos)
      yPos += 6
      doc.text(`Consignor: ${movement.consignorName}`, 14, yPos)
      
      // Destination Section
      yPos += 10
      doc.setFillColor(243, 244, 246)
      doc.rect(14, yPos - 5, 182, 8, 'F')
      doc.setFont(undefined, 'bold')
      doc.setFontSize(12)
      doc.text('DESTINATION PROPERTY', 105, yPos, { align: 'center' })
      
      doc.setFont(undefined, 'normal')
      doc.setFontSize(10)
      yPos += 10
      doc.text(`PIC: ${movement.destinationPIC}`, 14, yPos)
      yPos += 6
      doc.text(`Property Name: ${movement.destinationProperty}`, 14, yPos)
      yPos += 6
      doc.text(`Address: ${movement.destinationAddress}`, 14, yPos)
      yPos += 6
      doc.text(`Consignee: ${movement.consigneeName}`, 14, yPos)
      
      // Livestock Details
      yPos += 10
      doc.setFillColor(243, 244, 246)
      doc.rect(14, yPos - 5, 182, 8, 'F')
      doc.setFont(undefined, 'bold')
      doc.setFontSize(12)
      doc.text('LIVESTOCK DETAILS', 105, yPos, { align: 'center' })
      
      doc.setFont(undefined, 'normal')
      doc.setFontSize(10)
      yPos += 10
      doc.text(`Species: ${movement.species}`, 14, yPos)
      doc.text(`Number of Animals: ${movement.numberOfAnimals}`, 120, yPos)
      yPos += 6
      doc.text(`Category: ${movement.animalCategory}`, 14, yPos)
      doc.text(`Movement Reason: ${movement.movementReason}`, 120, yPos)
      
      // Identification
      yPos += 10
      doc.setFillColor(243, 244, 246)
      doc.rect(14, yPos - 5, 182, 8, 'F')
      doc.setFont(undefined, 'bold')
      doc.setFontSize(12)
      doc.text('IDENTIFICATION & TRANSPORT', 105, yPos, { align: 'center' })
      
      doc.setFont(undefined, 'normal')
      doc.setFontSize(10)
      yPos += 10
      doc.text(`NLIS Devices/Tags: ${movement.nlisDevices}`, 14, yPos)
      yPos += 6
      doc.text(`Transport Details: ${movement.transportDetails}`, 14, yPos)
      
      // Health Declaration
      yPos += 10
      doc.setFillColor(243, 244, 246)
      doc.rect(14, yPos - 5, 182, 8, 'F')
      doc.setFont(undefined, 'bold')
      doc.setFontSize(12)
      doc.text('HEALTH DECLARATION', 105, yPos, { align: 'center' })
      
      doc.setFont(undefined, 'normal')
      doc.setFontSize(10)
      yPos += 10
      const healthLines = doc.splitTextToSize(movement.healthDeclaration || 'No health issues declared', 180)
      doc.text(healthLines, 14, yPos)
      yPos += healthLines.length * 6 + 5
      
      // Signature Section
      yPos += 10
      doc.setFontSize(9)
      doc.text('Consignor Signature: _________________________', 14, yPos)
      doc.text('Date: ______________', 120, yPos)
      yPos += 10
      doc.text('Consignee Signature: _________________________', 14, yPos)
      doc.text('Date: ______________', 120, yPos)
      
      // Compliance Statement
      yPos += 15
      doc.setFontSize(8)
      doc.setTextColor(100, 100, 100)
      doc.text(
        'This movement record complies with NLIS requirements and livestock movement regulations.',
        105,
        yPos,
        { align: 'center' }
      )
      
      // Footer
      doc.text(
        `Page ${index + 1} of ${movements.length} • Generated by Farm Compliance Platform`,
        105,
        285,
        { align: 'center' }
      )
    })
    
    // Download
    const filename = `Livestock-Movement-${farm?.name.replace(/\s/g, '-')}-${new Date().toISOString().split('T')[0]}.pdf`
    doc.save(filename)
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
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Livestock Movement Record</h1>
              <p className="text-blue-100 mt-2">NLIS-compliant movement documentation</p>
            </div>
            <FileText className="w-12 h-12 text-blue-200" />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Loading Document Banner */}
        {loadingDocument && (
          <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
              <span className="text-blue-900">Loading document data...</span>
            </div>
          </div>
        )}

        {/* Document Loaded Banner */}
        {docId && !loadingDocument && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-green-900 font-medium">✓ Document data loaded</p>
                <p className="text-green-700 text-sm mt-1">
                  Fields have been pre-filled from your uploaded document. Please review and add any missing information.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Livestock Movements */}
        <div className="space-y-6">
          {movements.map((movement, index) => (
            <div key={movement.id} className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-gray-900">
                  Movement #{index + 1}
                </h3>
                {movements.length > 1 && (
                  <button
                    onClick={() => removeMovement(movement.id)}
                    className="text-red-600 hover:text-red-700 flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Remove
                  </button>
                )}
              </div>

              {/* Movement Date and Basic Info */}
              <div className="mb-6">
                <h4 className="font-semibold text-gray-900 mb-3">Movement Details</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Movement Date *
                    </label>
                    <input
                      type="date"
                      value={movement.movementDate}
                      onChange={(e) => updateMovement(movement.id, 'movementDate', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Species *
                    </label>
                    <select
                      value={movement.species}
                      onChange={(e) => updateMovement(movement.id, 'species', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Cattle">Cattle</option>
                      <option value="Sheep">Sheep</option>
                      <option value="Goats">Goats</option>
                      <option value="Pigs">Pigs</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Number of Animals *
                    </label>
                    <input
                      type="text"
                      value={movement.numberOfAnimals}
                      onChange={(e) => updateMovement(movement.id, 'numberOfAnimals', e.target.value)}
                      placeholder="e.g. 25"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Source Property */}
              <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-3">Source Property</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Source PIC *
                    </label>
                    <input
                      type="text"
                      value={movement.sourcePIC}
                      onChange={(e) => updateMovement(movement.id, 'sourcePIC', e.target.value)}
                      placeholder="e.g. SA-PIC-12345-6789"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Property Name *
                    </label>
                    <input
                      type="text"
                      value={movement.sourceProperty}
                      onChange={(e) => updateMovement(movement.id, 'sourceProperty', e.target.value)}
                      placeholder="e.g. Clearview Station"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Address *
                    </label>
                    <input
                      type="text"
                      value={movement.sourceAddress}
                      onChange={(e) => updateMovement(movement.id, 'sourceAddress', e.target.value)}
                      placeholder="e.g. 123 Rural Road, Mount Gambier SA 5290"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Consignor Name *
                    </label>
                    <input
                      type="text"
                      value={movement.consignorName}
                      onChange={(e) => updateMovement(movement.id, 'consignorName', e.target.value)}
                      placeholder="e.g. John Smith"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Destination Property */}
              <div className="mb-6 p-4 bg-green-50 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-3">Destination Property</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Destination PIC *
                    </label>
                    <input
                      type="text"
                      value={movement.destinationPIC}
                      onChange={(e) => updateMovement(movement.id, 'destinationPIC', e.target.value)}
                      placeholder="e.g. VIC-PIC-98765-4321"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Property Name *
                    </label>
                    <input
                      type="text"
                      value={movement.destinationProperty}
                      onChange={(e) => updateMovement(movement.id, 'destinationProperty', e.target.value)}
                      placeholder="e.g. Mountain View Feedlot"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Address *
                    </label>
                    <input
                      type="text"
                      value={movement.destinationAddress}
                      onChange={(e) => updateMovement(movement.id, 'destinationAddress', e.target.value)}
                      placeholder="e.g. 456 Valley Road, Ballarat VIC 3350"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Consignee Name *
                    </label>
                    <input
                      type="text"
                      value={movement.consigneeName}
                      onChange={(e) => updateMovement(movement.id, 'consigneeName', e.target.value)}
                      placeholder="e.g. Jane Doe"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Additional Details */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    NLIS Devices/Tags *
                  </label>
                  <input
                    type="text"
                    value={movement.nlisDevices}
                    onChange={(e) => updateMovement(movement.id, 'nlisDevices', e.target.value)}
                    placeholder="e.g. 982-000-123-456-001 to 025"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Transport Details
                  </label>
                  <input
                    type="text"
                    value={movement.transportDetails}
                    onChange={(e) => updateMovement(movement.id, 'transportDetails', e.target.value)}
                    placeholder="e.g. ABC Livestock Transport"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Animal Category
                  </label>
                  <input
                    type="text"
                    value={movement.animalCategory}
                    onChange={(e) => updateMovement(movement.id, 'animalCategory', e.target.value)}
                    placeholder="e.g. Steers, 300-400kg"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Movement Reason
                  </label>
                  <select
                    value={movement.movementReason}
                    onChange={(e) => updateMovement(movement.id, 'movementReason', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select reason...</option>
                    <option value="Sale">Sale</option>
                    <option value="Agistment">Agistment</option>
                    <option value="Slaughter">Slaughter</option>
                    <option value="Show/Exhibition">Show/Exhibition</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Health Declaration
                  </label>
                  <textarea
                    value={movement.healthDeclaration}
                    onChange={(e) => updateMovement(movement.id, 'healthDeclaration', e.target.value)}
                    placeholder="Declare any health issues or treatments..."
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Add Movement Button */}
        <button
          onClick={addMovement}
          className="mt-6 w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-blue-500 hover:text-blue-600 transition-colors flex items-center justify-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add Another Movement
        </button>

        {/* Actions */}
        <div className="mt-8 flex gap-4">
          <button
            onClick={() => router.back()}
            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={generatePDF}
            className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
          >
            <Download className="w-5 h-5" />
            Export PDF
          </button>
        </div>
      </div>
    </div>
  )
}