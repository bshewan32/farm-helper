// src/app/generate/page.tsx
'use client'

import { useRouter } from 'next/navigation'
import { 
  FileText, 
  Truck, 
  Shield, 
  ClipboardCheck,
  Leaf,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2
} from 'lucide-react'

interface DocumentType {
  id: string
  title: string
  description: string
  icon: any
  route: string
  available: boolean
  color: string
  requirements: string[]
}

export default function GenerateDocumentsPage() {
  const router = useRouter()

  const documentTypes: DocumentType[] = [
    {
      id: 'chemical-log',
      title: 'Chemical Usage Log',
      description: 'Record agricultural and veterinary chemical applications with APVMA compliance',
      icon: FileText,
      route: '/generate/chemical-log',
      available: true,
      color: 'green',
      requirements: ['AgVet Chemical Records', 'Farm Chemical Use']
    },
    {
      id: 'livestock-movement',
      title: 'Livestock Movement Record',
      description: 'NLIS-compliant movement records for cattle, sheep, goats, and pigs',
      icon: Truck,
      route: '/generate/livestock-movement',
      available: true,
      color: 'blue',
      requirements: ['NLIS Compliance', 'Livestock Movement Records']
    },
    {
      id: 'biosecurity-plan',
      title: 'Biosecurity Plan',
      description: 'Property biosecurity risk assessment and management plan',
      icon: Shield,
      route: '/generate/biosecurity-plan',
      available: false,
      color: 'red',
      requirements: ['Biosecurity Requirements', 'Property Risk Assessment']
    },
    {
      id: 'property-risk',
      title: 'Property Risk Assessment',
      description: 'Comprehensive property risk evaluation for biosecurity compliance',
      icon: AlertTriangle,
      route: '/generate/property-risk',
      available: false,
      color: 'orange',
      requirements: ['Biosecurity Plan', 'Farm Safety']
    },
    {
      id: 'organic-tracker',
      title: 'Organic Certification Tracker',
      description: 'Track organic certification requirements and compliance status',
      icon: Leaf,
      route: '/generate/organic-tracker',
      available: false,
      color: 'emerald',
      requirements: ['ACO Certification', 'NASAA Standards']
    },
    {
      id: 'animal-welfare',
      title: 'Animal Welfare Records',
      description: 'Document animal health, welfare checks, and treatment records',
      icon: ClipboardCheck,
      route: '/generate/animal-welfare',
      available: false,
      color: 'purple',
      requirements: ['Animal Welfare Standards', 'State Regulations']
    }
  ]

  const getColorClasses = (color: string, available: boolean) => {
    if (!available) {
      return {
        border: 'border-gray-200',
        bg: 'bg-gray-50',
        icon: 'text-gray-400',
        text: 'text-gray-900',
        hover: 'hover:border-gray-300'
      }
    }
    
    const colors: Record<string, any> = {
      green: {
        border: 'border-green-200',
        bg: 'bg-green-50',
        icon: 'text-green-600',
        text: 'text-green-900',
        hover: 'hover:border-green-300 hover:shadow-md'
      },
      blue: {
        border: 'border-blue-200',
        bg: 'bg-blue-50',
        icon: 'text-blue-600',
        text: 'text-blue-900',
        hover: 'hover:border-blue-300 hover:shadow-md'
      },
      red: {
        border: 'border-red-200',
        bg: 'bg-red-50',
        icon: 'text-red-600',
        text: 'text-red-900',
        hover: 'hover:border-red-300 hover:shadow-md'
      },
      orange: {
        border: 'border-orange-200',
        bg: 'bg-orange-50',
        icon: 'text-orange-600',
        text: 'text-orange-900',
        hover: 'hover:border-orange-300 hover:shadow-md'
      },
      emerald: {
        border: 'border-emerald-200',
        bg: 'bg-emerald-50',
        icon: 'text-emerald-600',
        text: 'text-emerald-900',
        hover: 'hover:border-emerald-300 hover:shadow-md'
      },
      purple: {
        border: 'border-purple-200',
        bg: 'bg-purple-50',
        icon: 'text-purple-600',
        text: 'text-purple-900',
        hover: 'hover:border-purple-300 hover:shadow-md'
      }
    }
    
    return colors[color]
  }

  const handleDocumentClick = (doc: DocumentType) => {
    if (doc.available) {
      router.push(doc.route)
    }
  }

  const availableCount = documentTypes.filter(d => d.available).length
  const totalCount = documentTypes.length

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push('/dashboard')}
                className="text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">
                  Generate Compliance Documents
                </h1>
                <p className="text-gray-600 mt-1">
                  Choose a document type to create AI-assisted compliance records
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Status Banner */}
        <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg p-6 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                {availableCount} of {totalCount} Document Types Available
              </h3>
              <p className="text-sm text-gray-700">
                We're continuously adding new compliance document types. Upload your documents 
                to help our AI learn what you need most.
              </p>
            </div>
            <CheckCircle2 className="w-12 h-12 text-green-600 flex-shrink-0" />
          </div>
        </div>

        {/* Document Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {documentTypes.map((doc) => {
            const Icon = doc.icon
            const colors = getColorClasses(doc.color, doc.available)
            
            return (
              <button
                key={doc.id}
                onClick={() => handleDocumentClick(doc)}
                disabled={!doc.available}
                className={`relative text-left p-6 border-2 rounded-lg transition-all ${colors.border} ${colors.bg} ${colors.hover} ${
                  !doc.available ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'
                }`}
              >
                {/* Available Badge */}
                {doc.available && (
                  <div className="absolute top-4 right-4">
                    <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">
                      Available
                    </span>
                  </div>
                )}

                {/* Coming Soon Badge */}
                {!doc.available && (
                  <div className="absolute top-4 right-4">
                    <span className="px-2 py-1 bg-gray-200 text-gray-700 text-xs font-medium rounded-full">
                      Coming Soon
                    </span>
                  </div>
                )}

                {/* Icon */}
                <div className={`w-12 h-12 ${colors.bg} rounded-lg flex items-center justify-center mb-4`}>
                  <Icon className={`w-6 h-6 ${colors.icon}`} />
                </div>

                {/* Title */}
                <h3 className={`text-lg font-bold ${colors.text} mb-2`}>
                  {doc.title}
                </h3>

                {/* Description */}
                <p className="text-sm text-gray-700 mb-4">
                  {doc.description}
                </p>

                {/* Requirements */}
                <div className="space-y-1">
                  <p className="text-xs font-medium text-gray-500 uppercase">
                    Covers:
                  </p>
                  {doc.requirements.map((req, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs text-gray-600">
                      <div className={`w-1 h-1 rounded-full ${
                        doc.available ? colors.icon.replace('text-', 'bg-') : 'bg-gray-400'
                      }`} />
                      {req}
                    </div>
                  ))}
                </div>

                {/* CTA */}
                {doc.available && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <span className={`text-sm font-medium ${colors.icon}`}>
                      Generate Document →
                    </span>
                  </div>
                )}
              </button>
            )
          })}
        </div>

        {/* Help Section */}
        <div className="mt-8 bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-3">How It Works</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <div className="w-8 h-8 bg-green-100 text-green-700 rounded-full flex items-center justify-center font-bold text-sm mb-3">
                1
              </div>
              <h4 className="font-semibold text-gray-900 mb-1">Choose Document Type</h4>
              <p className="text-sm text-gray-600">
                Select the compliance document you need to generate
              </p>
            </div>
            <div>
              <div className="w-8 h-8 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-bold text-sm mb-3">
                2
              </div>
              <h4 className="font-semibold text-gray-900 mb-1">Review AI Pre-Filled Data</h4>
              <p className="text-sm text-gray-600">
                Our AI extracts data from your uploaded documents and pre-fills the form
              </p>
            </div>
            <div>
              <div className="w-8 h-8 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center font-bold text-sm mb-3">
                3
              </div>
              <h4 className="font-semibold text-gray-900 mb-1">Export Professional PDF</h4>
              <p className="text-sm text-gray-600">
                Download inspector-ready PDFs for your compliance records
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}