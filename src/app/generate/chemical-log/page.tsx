// src/app/generate/chemical-log/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { FileText, Plus, Trash2, Download, Loader2, AlertCircle } from 'lucide-react'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

interface ChemicalApplication {
  id: string
  date: string
  chemicalName: string
  activeIngredient: string
  apvmaNumber: string
  quantity: string
  unit: string
  paddock: string
  applicationMethod: string
  weatherConditions: string
  operator: string
  withholdingPeriod: string
}

interface Farm {
  id: string
  name: string
  location: string
}

export default function ChemicalLogPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const docId = searchParams.get('docId')
  
  const [farm, setFarm] = useState<Farm | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingDocument, setLoadingDocument] = useState(false)
  const [applications, setApplications] = useState<ChemicalApplication[]>([
    {
      id: '1',
      date: new Date().toISOString().split('T')[0],
      chemicalName: '',
      activeIngredient: '',
      apvmaNumber: '',
      quantity: '',
      unit: 'L',
      paddock: '',
      applicationMethod: '',
      weatherConditions: '',
      operator: '',
      withholdingPeriod: '',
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
        
        // Pre-fill form with extracted data
        const extractedData = document.extracted_data

        // Handle chemical invoice data
        if (extractedData.products && Array.isArray(extractedData.products)) {
          const newApplications = extractedData.products.map((product: any, index: number) => ({
            id: (index + 1).toString(),
            date: extractedData.invoiceDate || extractedData.date || new Date().toISOString().split('T')[0],
            chemicalName: product.description || product.chemicalName || '',
            activeIngredient: product.activeIngredient || '',
            apvmaNumber: product.apvma || product.apvmaNumber || '',
            quantity: product.quantity || '',
            unit: product.unit || 'L',
            paddock: '', // Farmer needs to add
            applicationMethod: '', // Farmer needs to add
            weatherConditions: '', // Farmer needs to add
            operator: '', // Farmer needs to add
            withholdingPeriod: product.withholdingPeriod || product.whp || '',
          }))
          
          setApplications(newApplications)
        } else {
          // Single product or different format
          setApplications([{
            id: '1',
            date: extractedData.invoiceDate || extractedData.date || new Date().toISOString().split('T')[0],
            chemicalName: extractedData.chemicalName || extractedData.product || '',
            activeIngredient: extractedData.activeIngredient || '',
            apvmaNumber: extractedData.apvma || extractedData.apvmaNumber || '',
            quantity: extractedData.quantity || '',
            unit: extractedData.unit || 'L',
            paddock: '',
            applicationMethod: '',
            weatherConditions: '',
            operator: '',
            withholdingPeriod: extractedData.withholdingPeriod || '',
          }])
        }
      }
    } catch (error) {
      console.error('Error loading document:', error)
      alert('Failed to load document data. Starting with blank form.')
    } finally {
      setLoadingDocument(false)
    }
  }

  const addApplication = () => {
    const newApplication: ChemicalApplication = {
      id: Date.now().toString(),
      date: new Date().toISOString().split('T')[0],
      chemicalName: '',
      activeIngredient: '',
      apvmaNumber: '',
      quantity: '',
      unit: 'L',
      paddock: '',
      applicationMethod: '',
      weatherConditions: '',
      operator: '',
      withholdingPeriod: '',
    }
    setApplications([...applications, newApplication])
  }

  const removeApplication = (id: string) => {
    if (applications.length > 1) {
      setApplications(applications.filter(app => app.id !== id))
    }
  }

  const updateApplication = (id: string, field: keyof ChemicalApplication, value: string) => {
    setApplications(applications.map(app => 
      app.id === id ? { ...app, [field]: value } : app
    ))
  }

  const generatePDF = () => {
    const doc = new jsPDF()
    
    // Header
    doc.setFillColor(34, 197, 94) // Green
    doc.rect(0, 0, 210, 40, 'F')
    
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(24)
    doc.text('AgVet Chemical Usage Log', 105, 20, { align: 'center' })
    
    doc.setFontSize(12)
    doc.text('Farm Compliance Record', 105, 30, { align: 'center' })
    
    // Farm Details
    doc.setTextColor(0, 0, 0)
    doc.setFontSize(11)
    doc.text(`Farm: ${farm?.name || 'N/A'}`, 14, 50)
    doc.text(`Location: ${farm?.location || 'N/A'}`, 14, 56)
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 62)
    
    // Applications Table
    const tableData = applications.map(app => [
      app.date,
      app.chemicalName,
      app.activeIngredient,
      app.apvmaNumber,
      `${app.quantity} ${app.unit}`,
      app.paddock,
      app.applicationMethod,
      app.weatherConditions,
      app.operator,
      app.withholdingPeriod,
    ])
    
    autoTable(doc, {
      startY: 70,
      head: [[
        'Date',
        'Chemical Name',
        'Active Ingredient',
        'APVMA',
        'Quantity',
        'Paddock',
        'Method',
        'Weather',
        'Operator',
        'WHP',
      ]],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [34, 197, 94] },
      styles: { fontSize: 8, cellPadding: 2 },
      columnStyles: {
        0: { cellWidth: 18 },
        1: { cellWidth: 25 },
        2: { cellWidth: 22 },
        3: { cellWidth: 15 },
        4: { cellWidth: 15 },
        5: { cellWidth: 18 },
        6: { cellWidth: 20 },
        7: { cellWidth: 18 },
        8: { cellWidth: 18 },
        9: { cellWidth: 15 },
      },
    })
    
    // Compliance Statement
    const finalY = (doc as any).lastAutoTable.finalY || 150
    doc.setFontSize(9)
    doc.setTextColor(100, 100, 100)
    doc.text(
      'This chemical usage log complies with AgVet chemical record-keeping requirements.',
      105,
      finalY + 15,
      { align: 'center' }
    )
    
    // Signature Section
    doc.text('Signed: _________________________', 14, finalY + 30)
    doc.text('Date: _________________________', 120, finalY + 30)
    
    // Footer
    doc.setFontSize(8)
    doc.text(
      `Page 1 of 1 • Generated by Farm Compliance Platform`,
      105,
      285,
      { align: 'center' }
    )
    
    // Download
    const filename = `Chemical-Log-${farm?.name.replace(/\s/g, '-')}-${new Date().toISOString().split('T')[0]}.pdf`
    doc.save(filename)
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
      <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">AgVet Chemical Usage Log</h1>
              <p className="text-green-100 mt-2">Record chemical applications for compliance</p>
            </div>
            <FileText className="w-12 h-12 text-green-200" />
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

        {/* Farm Info */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Farm Details</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Farm Name
              </label>
              <input
                type="text"
                value={farm?.name || ''}
                readOnly
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Location
              </label>
              <input
                type="text"
                value={farm?.location || ''}
                readOnly
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
              />
            </div>
          </div>
        </div>

        {/* Chemical Applications */}
        <div className="space-y-6">
          {applications.map((app, index) => (
            <div key={app.id} className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">
                  Application #{index + 1}
                </h3>
                {applications.length > 1 && (
                  <button
                    onClick={() => removeApplication(app.id)}
                    className="text-red-600 hover:text-red-700 flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    Remove
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Application Date *
                  </label>
                  <input
                    type="date"
                    value={app.date}
                    onChange={(e) => updateApplication(app.id, 'date', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Chemical Name *
                  </label>
                  <input
                    type="text"
                    value={app.chemicalName}
                    onChange={(e) => updateApplication(app.id, 'chemicalName', e.target.value)}
                    placeholder="e.g. Roundup PowerMAX"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Active Ingredient *
                  </label>
                  <input
                    type="text"
                    value={app.activeIngredient}
                    onChange={(e) => updateApplication(app.id, 'activeIngredient', e.target.value)}
                    placeholder="e.g. Glyphosate 570g/L"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    APVMA Number *
                  </label>
                  <input
                    type="text"
                    value={app.apvmaNumber}
                    onChange={(e) => updateApplication(app.id, 'apvmaNumber', e.target.value)}
                    placeholder="e.g. 67699"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Quantity *
                    </label>
                    <input
                      type="text"
                      value={app.quantity}
                      onChange={(e) => updateApplication(app.id, 'quantity', e.target.value)}
                      placeholder="20"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Unit
                    </label>
                    <select
                      value={app.unit}
                      onChange={(e) => updateApplication(app.id, 'unit', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    >
                      <option value="L">L (Litres)</option>
                      <option value="kg">kg (Kilograms)</option>
                      <option value="mL">mL (Millilitres)</option>
                      <option value="g">g (Grams)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Paddock/Area *
                  </label>
                  <input
                    type="text"
                    value={app.paddock}
                    onChange={(e) => updateApplication(app.id, 'paddock', e.target.value)}
                    placeholder="e.g. North Paddock"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Application Method *
                  </label>
                  <input
                    type="text"
                    value={app.applicationMethod}
                    onChange={(e) => updateApplication(app.id, 'applicationMethod', e.target.value)}
                    placeholder="e.g. Boom spray"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Weather Conditions *
                  </label>
                  <input
                    type="text"
                    value={app.weatherConditions}
                    onChange={(e) => updateApplication(app.id, 'weatherConditions', e.target.value)}
                    placeholder="e.g. Clear, 18°C, light wind"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Operator Name *
                  </label>
                  <input
                    type="text"
                    value={app.operator}
                    onChange={(e) => updateApplication(app.id, 'operator', e.target.value)}
                    placeholder="e.g. John Smith"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Withholding Period
                  </label>
                  <input
                    type="text"
                    value={app.withholdingPeriod}
                    onChange={(e) => updateApplication(app.id, 'withholdingPeriod', e.target.value)}
                    placeholder="e.g. 7 days"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Add Application Button */}
        <button
          onClick={addApplication}
          className="mt-6 w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-green-500 hover:text-green-600 transition-colors flex items-center justify-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add Another Application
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
            className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
          >
            <Download className="w-5 h-5" />
            Export PDF
          </button>
        </div>
      </div>
    </div>
  )
}