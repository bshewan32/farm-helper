// src/app/documents/page.tsx
'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { 
  Upload, 
  FileText, 
  Image as ImageIcon,
  File,
  CheckCircle2,
  Loader2,
  X,
  Camera,
  Sparkles,
  AlertCircle
} from 'lucide-react'

interface UploadedFile {
  id: string
  documentId?: string // Database ID after saving
  name: string
  size: number
  type: string
  status: 'uploading' | 'analyzing' | 'complete' | 'error'
  progress: number
  analysis?: {
    documentType: string
    category: string
    extractedData: any
    confidence: number
    relatedRegulations: string[]
  }
  error?: string
}

interface Farm {
  id: string
  name: string
}

const getDocumentActionButton = (analysis: any, documentId?: string) => {
  const docType = analysis.documentType?.toLowerCase() || ''
  const category = analysis.category?.toLowerCase() || ''
  
  // Check for livestock/movement related documents
  if (
    docType.includes('livestock') || 
    docType.includes('movement') || 
    docType.includes('consignment') ||
    docType.includes('nlis') ||
    category.includes('livestock') ||
    category.includes('movement')
  ) {
    return {
      route: documentId ? `/generate/livestock-movement?docId=${documentId}` : '/generate/livestock-movement',
      label: 'Generate Livestock Movement Record',
      description: 'Create NLIS-compliant movement record from this data',
      color: 'blue'
    }
  }
  
  // Check for chemical/AgVet related documents
  if (
    docType.includes('chemical') || 
    docType.includes('invoice') || 
    docType.includes('agvet') ||
    category.includes('chemical') ||
    category.includes('purchase')
  ) {
    return {
      route: documentId ? `/generate/chemical-log?docId=${documentId}` : '/generate/chemical-log',
      label: 'Generate Chemical Usage Log',
      description: 'Create AgVet compliance record from this data',
      color: 'green'
    }
  }
  
  // Default - show all options
  return {
    route: documentId ? `/generate?docId=${documentId}` : '/generate',
    label: 'View Available Document Types',
    description: 'Choose which compliance document to generate',
    color: 'gray'
  }
}

export default function DocumentsPage() {
  const router = useRouter()
  const [farm, setFarm] = useState<Farm | null>(null)
  const [loading, setLoading] = useState(true)
  const [files, setFiles] = useState<UploadedFile[]>([])
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    const loadFarm = async () => {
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
        
        // TODO: Load existing documents from database
        
      } catch (error) {
        console.error('Error loading farm:', error)
      } finally {
        setLoading(false)
      }
    }

    loadFarm()
  }, [router])

  // Save analysis result to database
  const saveToDatabase = async (analysis: any, file: File, farmId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser()

      const { data, error } = await supabase
        .from('documents')
        .insert({
          farm_id: farmId,
          name: file.name,
          file_type: file.type,
          file_size: file.size,
          document_type: analysis.documentType,
          category: analysis.category,
          confidence: analysis.confidence,
          extracted_data: analysis.extractedData,
          related_regulations: analysis.relatedRegulations,
          status: 'complete',
          analyzed_at: new Date().toISOString(),
          created_by: user?.id,
        })
        .select('id')
        .single()

      if (error) {
        console.error('Database error:', error)
        throw error
      }
      
      return data.id
    } catch (error) {
      console.error('Error saving to database:', error)
      throw error
    }
  }
  
  const analyzeDocument = async (file: File): Promise<any> => {
    const formData = new FormData()
    formData.append('file', file)

    const response = await fetch('/api/analyze-document', {
      method: 'POST',
      body: formData,
    })

    if (!response.ok) {
      throw new Error('Failed to analyze document')
    }

    return await response.json()
  }

  const handleFiles = async (fileList: FileList) => {
    const newFiles = Array.from(fileList).map(file => ({
      id: Math.random().toString(36).substring(7),
      name: file.name,
      size: file.size,
      type: file.type,
      status: 'uploading' as const,
      progress: 0,
    }))

    setFiles(prev => [...prev, ...newFiles])

    // Process each file
    for (let i = 0; i < newFiles.length; i++) {
      const fileData = newFiles[i]
      const actualFile = fileList[i]

      try {
        // Update to uploading
        setFiles(prev => prev.map(f => 
          f.id === fileData.id 
            ? { ...f, status: 'uploading', progress: 50 }
            : f
        ))

        // Simulate upload to Supabase Storage
        // TODO: Actually upload to Supabase Storage
        await new Promise(resolve => setTimeout(resolve, 500))

        // Update to analyzing
        setFiles(prev => prev.map(f => 
          f.id === fileData.id 
            ? { ...f, status: 'analyzing', progress: 70 }
            : f
        ))

        // Run AI analysis
        const analysis = await analyzeDocument(actualFile)

        // Save to database
        let documentId: string | undefined
        if (farm?.id) {
          try {
            documentId = await saveToDatabase(analysis, actualFile, farm.id)
            console.log('Document saved to database with ID:', documentId)
          } catch (dbError) {
            console.error('Failed to save to database:', dbError)
            // Continue anyway - we still have the analysis
          }
        }

        // Update to complete
        setFiles(prev => prev.map(f => 
          f.id === fileData.id 
            ? { ...f, status: 'complete', progress: 100, analysis, documentId }
            : f
        ))

      } catch (error) {
        console.error('Error processing file:', error)
        setFiles(prev => prev.map(f => 
          f.id === fileData.id 
            ? { ...f, status: 'error', error: 'Failed to process file' }
            : f
        ))
      }
    }
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files)
    }
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files)
    }
  }

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id))
  }

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <ImageIcon className="w-5 h-5" />
    if (type.includes('pdf')) return <FileText className="w-5 h-5" />
    return <File className="w-5 h-5" />
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-green-600 animate-spin" />
      </div>
    )
  }

  if (!farm) return null

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Document Upload</h1>
              <p className="text-gray-600 mt-1">Upload your farm documents for AI analysis</p>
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
        {/* AI Intelligence Banner */}
        <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg p-6 mb-8">
          <div className="flex items-start gap-4">
            <Sparkles className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">
                AI-Powered Document Analysis
              </h3>
              <p className="text-sm text-gray-700 mb-3">
                Upload your invoices, receipts, certificates, and records. Our AI will:
              </p>
              <ul className="text-sm text-gray-700 space-y-1">
                <li>✓ Automatically classify document types</li>
                <li>✓ Extract key data (dates, amounts, chemicals, livestock numbers)</li>
                <li>✓ Match documents to compliance requirements</li>
                <li>✓ Identify missing information and gaps</li>
                <li>✓ Save everything to your secure farm database</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Upload Area */}
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
            isDragging 
              ? 'border-green-500 bg-green-50' 
              : 'border-gray-300 bg-white hover:border-gray-400'
          }`}
        >
          <Upload className={`w-12 h-12 mx-auto mb-4 ${isDragging ? 'text-green-600' : 'text-gray-400'}`} />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Drop your documents here
          </h3>
          <p className="text-sm text-gray-600 mb-4">
            or click to browse your files
          </p>
          
          <div className="flex items-center justify-center gap-4">
            <label className="cursor-pointer px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors">
              <input
                type="file"
                multiple
                accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
                onChange={handleFileInput}
                className="hidden"
              />
              Choose Files
            </label>
            
            <button className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2">
              <Camera className="w-5 h-5" />
              Take Photo
            </button>
          </div>

          <p className="text-xs text-gray-500 mt-4">
            Supports: PDF, Images (JPG, PNG), Word, Excel • Max 10MB per file
          </p>
        </div>

        {/* Uploaded Files List */}
        {files.length > 0 && (
          <div className="mt-8 bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">
                Uploaded Documents ({files.length})
              </h2>
            </div>

            <div className="divide-y divide-gray-200">
              {files.map((file) => (
                <div key={file.id} className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 text-gray-400">
                      {getFileIcon(file.type)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div>
                          <h4 className="font-medium text-gray-900 truncate">
                            {file.name}
                          </h4>
                          <p className="text-sm text-gray-500">
                            {formatFileSize(file.size)}
                          </p>
                        </div>

                        <button
                          onClick={() => removeFile(file.id)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      {/* Status */}
                      {file.status === 'uploading' && (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Uploading...
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-green-600 h-2 rounded-full transition-all"
                              style={{ width: `${file.progress}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {file.status === 'analyzing' && (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-sm text-blue-600">
                            <Sparkles className="w-4 h-4 animate-pulse" />
                            AI is analyzing this document...
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-blue-600 h-2 rounded-full transition-all"
                              style={{ width: `${file.progress}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {file.status === 'complete' && file.analysis && (
                        <div className="mt-3 space-y-3">
                          <div className="flex items-center gap-2 text-sm text-green-600">
                            <CheckCircle2 className="w-4 h-4" />
                            Analysis complete • {file.documentId ? 'Saved to database' : 'Ready to save'}
                          </div>

                          <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <div>
                                <span className="text-xs font-medium text-gray-500">Document Type</span>
                                <p className="font-medium text-gray-900">{file.analysis.documentType}</p>
                              </div>
                              <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                                {Math.round(file.analysis.confidence * 100)}% confidence
                              </span>
                            </div>

                            {Object.keys(file.analysis.extractedData).length > 0 && (
                              <div>
                                <span className="text-xs font-medium text-gray-500 block mb-2">Extracted Data</span>
                                <div className="space-y-1">
                                  {Object.entries(file.analysis.extractedData).slice(0, 5).map(([key, value]) => (
                                    <div key={key} className="flex items-start gap-2 text-sm">
                                      <span className="text-gray-600 capitalize">{key}:</span>
                                      <span className="text-gray-900 font-medium">
                                        {typeof value === 'object' ? JSON.stringify(value).slice(0, 50) + '...' : String(value)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {file.analysis.relatedRegulations.length > 0 && (
                              <div>
                                <span className="text-xs font-medium text-gray-500 block mb-2">
                                  Covers These Compliance Requirements:
                                </span>
                                <div className="flex flex-wrap gap-2">
                                  {file.analysis.relatedRegulations.map((reg) => (
                                    <span 
                                      key={reg}
                                      className="px-3 py-1 bg-blue-50 text-blue-700 text-xs rounded-full"
                                    >
                                      {reg}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Action Button */}
                            {file.documentId && (
                              <div className="pt-3 border-t border-gray-200">
                                <button
                                  onClick={() => {
                                    const action = getDocumentActionButton(file.analysis!, file.documentId)
                                    router.push(action.route)
                                  }}
                                  className="w-full px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                                >
                                  {getDocumentActionButton(file.analysis!, file.documentId).label}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {file.status === 'error' && (
                        <div className="flex items-center gap-2 text-sm text-red-600 mt-2">
                          <AlertCircle className="w-4 h-4" />
                          {file.error || 'Failed to process file'}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Next Steps */}
        {files.some(f => f.status === 'complete') && (
          <div className="mt-8 bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">What's Next?</h3>
            <p className="text-gray-700 mb-4">
              Based on the documents you've uploaded, here are the compliance forms you can generate:
            </p>
            <div className="space-y-3">
              {/* Dynamically show action buttons based on uploaded documents */}
              {(() => {
                const completedFiles = files.filter(f => f.status === 'complete' && f.analysis && f.documentId)
                
                if (completedFiles.length === 0) {
                  return (
                    <>
                      <button 
                        onClick={() => router.push('/compliance')}
                        className="w-full text-left px-4 py-3 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 transition-colors"
                      >
                        <div className="font-medium text-green-900">View Your Compliance Status</div>
                        <div className="text-sm text-green-700">See what you're missing and what's expiring soon</div>
                      </button>
                      
                      <button 
                        onClick={() => router.push('/generate')}
                        className="w-full text-left px-4 py-3 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
                      >
                        <div className="font-medium text-blue-900">Browse All Document Types</div>
                        <div className="text-sm text-blue-700">View all available compliance documents you can generate</div>
                      </button>
                    </>
                  )
                }
                
                const actions = completedFiles.map(f => getDocumentActionButton(f.analysis!, f.documentId))
                
                // Remove duplicates based on base route (without docId)
                const uniqueActions = Array.from(
                  new Map(actions.map(item => [item.route.split('?')[0], item])).values()
                )
                
                return uniqueActions.map((action, index) => {
                  const colorClasses = {
                    green: {
                      bg: 'bg-green-50',
                      border: 'border-green-200',
                      hover: 'hover:bg-green-100',
                      text: 'text-green-900',
                      subtext: 'text-green-700'
                    },
                    blue: {
                      bg: 'bg-blue-50',
                      border: 'border-blue-200',
                      hover: 'hover:bg-blue-100',
                      text: 'text-blue-900',
                      subtext: 'text-blue-700'
                    },
                    gray: {
                      bg: 'bg-gray-50',
                      border: 'border-gray-200',
                      hover: 'hover:bg-gray-100',
                      text: 'text-gray-900',
                      subtext: 'text-gray-700'
                    }
                  }
                  
                  const colors = colorClasses[action.color as keyof typeof colorClasses] || colorClasses.gray
                  
                  return (
                    <button 
                      key={index}
                      onClick={() => router.push(action.route)}
                      className={`w-full text-left px-4 py-3 ${colors.bg} border ${colors.border} rounded-lg ${colors.hover} transition-colors`}
                    >
                      <div className={`font-medium ${colors.text}`}>{action.label}</div>
                      <div className={`text-sm ${colors.subtext}`}>{action.description}</div>
                    </button>
                  )
                })
              })()}
              
              {/* Always show compliance status as last option */}
              <button 
                onClick={() => router.push('/compliance')}
                className="w-full text-left px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="font-medium text-gray-900">View Your Compliance Status</div>
                <div className="text-sm text-gray-700">See all your compliance requirements and gaps</div>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}