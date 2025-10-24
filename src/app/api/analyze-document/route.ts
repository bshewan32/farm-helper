// src/app/api/analyze-document/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { analyzeDocument } from '@/lib/ai-document-analyzer'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    
    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // Analyze with AI
    const analysis = await analyzeDocument(
      buffer,
      file.type,
      file.name
    )

    return NextResponse.json(analysis)

  } catch (error) {
    console.error('Analysis API error:', error)
    return NextResponse.json(
      { error: 'Failed to analyze document' },
      { status: 500 }
    )
  }
}