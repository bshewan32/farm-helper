// src/lib/ai-document-analyzer.ts
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export interface DocumentAnalysis {
  documentType: string
  category: string
  confidence: number
  extractedData: Record<string, any>
  relatedRegulations: string[]
}

// Helper to extract JSON from markdown code blocks
function extractJSON(content: string): string {
  const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
  if (jsonMatch) {
    return jsonMatch[1].trim()
  }
  return content.trim()
}

// Extract text from PDF using pdf2json (Next.js compatible)
async function extractTextFromPDF(buffer: Buffer): Promise<string> {
  try {
    const PDFParser = (await import('pdf2json')).default
    
    return new Promise((resolve, reject) => {
      const pdfParser = new PDFParser()
      
      pdfParser.on('pdfParser_dataError', (errData: any) => {
        reject(new Error(errData.parserError || 'PDF parsing failed'))
      })
      
      pdfParser.on('pdfParser_dataReady', (pdfData: any) => {
        try {
          // Extract text from all pages
          let fullText = ''
          
          if (pdfData.Pages) {
            pdfData.Pages.forEach((page: any, pageIndex: number) => {
              if (page.Texts) {
                const pageText = page.Texts
                  .map((textItem: any) => {
                    return textItem.R
                      .map((r: any) => decodeURIComponent(r.T))
                      .join(' ')
                  })
                  .join(' ')
                
                fullText += `\n--- Page ${pageIndex + 1} ---\n${pageText}`
              }
            })
          }
          
          resolve(fullText.trim())
        } catch (error) {
          reject(new Error('Failed to process PDF data'))
        }
      })
      
      // Parse the buffer
      pdfParser.parseBuffer(buffer)
    })
  } catch (error) {
    console.error('PDF extraction error:', error)
    throw new Error('Failed to extract text from PDF. The file may be corrupted or password-protected.')
  }
}

// Extract text from DOCX using mammoth
async function extractTextFromDOCX(buffer: Buffer): Promise<string> {
  try {
    const mammoth = await import('mammoth')
    const result = await mammoth.extractRawText({ buffer })
    return result.value
  } catch (error) {
    console.error('DOCX extraction error:', error)
    throw new Error('Failed to extract text from DOCX')
  }
}

// Analyze text-based documents (PDF, DOCX)
async function analyzeTextDocument(
  extractedText: string,
  fileName: string
): Promise<DocumentAnalysis> {
  const prompt = `You are an AI assistant analyzing farm compliance documents for Australian farmers.

Analyze this document text and extract:
1. Document Type (e.g., "Chemical Invoice", "Livestock Certificate", "Movement Record", "Organic Certificate")
2. Category (e.g., "Chemical Purchase", "Livestock ID", "Certification")
3. All relevant data (dates, amounts, chemical names, livestock numbers, supplier names, APVMA numbers, etc.)
4. Which Australian farm regulations this document relates to

Document text:
${extractedText.substring(0, 8000)} ${extractedText.length > 8000 ? '...(truncated)' : ''}

IMPORTANT: Respond with ONLY a valid JSON object, no markdown formatting or code blocks.

JSON format:
{
  "documentType": "string",
  "category": "string",
  "confidence": 0.0-1.0,
  "extractedData": {
    "key": "value"
  },
  "relatedRegulations": ["regulation1", "regulation2"]
}

Common Australian farm regulations to match against:
- AgVet Chemical Records (chemicals/pesticides)
- NLIS Registration (livestock identification)
- Livestock Movement Records (animal movements)
- Organic Certification (ACO, NASAA, etc.)
- Biosecurity Plan
- Animal Welfare Standards
- Food Safety Program (HACCP)`

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
      max_tokens: 1500,
      temperature: 0.2,
      response_format: { type: "json_object" },
    })

    const content = response.choices[0].message.content || '{}'
    const cleanedContent = extractJSON(content)
    const analysis = JSON.parse(cleanedContent) as DocumentAnalysis
    return analysis

  } catch (error) {
    console.error('Error analyzing text document:', error)
    
    return {
      documentType: 'Analysis Failed',
      category: 'Uncategorized',
      confidence: 0,
      extractedData: {
        fileName,
        error: error instanceof Error ? error.message : 'Failed to analyze document',
      },
      relatedRegulations: [],
    }
  }
}

// Analyze image documents using Vision API
async function analyzeImageDocument(
  fileBuffer: Buffer,
  mimeType: string,
  fileName: string
): Promise<DocumentAnalysis> {
  const prompt = `You are an AI assistant analyzing farm compliance documents for Australian farmers.

Analyze this document and extract:
1. Document Type (e.g., "Chemical Invoice", "Livestock Certificate", "Movement Record", "Organic Certificate")
2. Category (e.g., "Chemical Purchase", "Livestock ID", "Certification")
3. All relevant data (dates, amounts, chemical names, livestock numbers, supplier names, etc.)
4. Which Australian farm regulations this document relates to

IMPORTANT: Respond with ONLY the JSON object, no markdown formatting or code blocks.

JSON format:
{
  "documentType": "string",
  "category": "string",
  "confidence": 0.0-1.0,
  "extractedData": {
    "key": "value"
  },
  "relatedRegulations": ["regulation1", "regulation2"]
}

Common Australian farm regulations to match against:
- AgVet Chemical Records (chemicals/pesticides)
- NLIS Registration (livestock identification)
- Livestock Movement Records (animal movements)
- Organic Certification (ACO, NASAA, etc.)
- Biosecurity Plan
- Animal Welfare Standards
- Food Safety Program (HACCP)`

  try {
    const base64Image = fileBuffer.toString('base64')
    const dataUrl = `data:${mimeType};base64,${base64Image}`

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            {
              type: 'image_url',
              image_url: { url: dataUrl },
            },
          ],
        },
      ],
      max_tokens: 1500,
      temperature: 0.2,
      response_format: { type: "json_object" },
    })

    const content = response.choices[0].message.content || '{}'
    const cleanedContent = extractJSON(content)
    const analysis = JSON.parse(cleanedContent) as DocumentAnalysis
    return analysis

  } catch (error) {
    console.error('Error analyzing image:', error)
    
    return {
      documentType: 'Analysis Failed',
      category: 'Uncategorized',
      confidence: 0,
      extractedData: {
        fileName,
        error: error instanceof Error ? error.message : 'Failed to analyze document',
      },
      relatedRegulations: [],
    }
  }
}

// Main document analyzer - routes to appropriate handler
export async function analyzeDocument(
  fileBuffer: Buffer,
  mimeType: string,
  fileName: string
): Promise<DocumentAnalysis> {
  
  // Route based on file type
  if (mimeType.startsWith('image/')) {
    // Handle images with Vision API
    return analyzeImageDocument(fileBuffer, mimeType, fileName)
  } 
  else if (mimeType === 'application/pdf') {
    // Extract text from PDF and analyze
    try {
      const extractedText = await extractTextFromPDF(fileBuffer)
      
      if (!extractedText || extractedText.length < 50) {
        return {
          documentType: 'Empty or Unreadable PDF',
          category: 'Uncategorized',
          confidence: 0,
          extractedData: {
            fileName,
            error: 'Could not extract text from PDF. It may be scanned or image-based.',
          },
          relatedRegulations: [],
        }
      }
      
      return analyzeTextDocument(extractedText, fileName)
    } catch (error) {
      return {
        documentType: 'PDF Processing Failed',
        category: 'Uncategorized',
        confidence: 0,
        extractedData: {
          fileName,
          error: error instanceof Error ? error.message : 'Failed to process PDF',
        },
        relatedRegulations: [],
      }
    }
  }
  else if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimeType === 'application/msword'
  ) {
    // Extract text from DOCX and analyze
    try {
      const extractedText = await extractTextFromDOCX(fileBuffer)
      
      if (!extractedText || extractedText.length < 50) {
        return {
          documentType: 'Empty or Unreadable Document',
          category: 'Uncategorized',
          confidence: 0,
          extractedData: {
            fileName,
            error: 'Could not extract text from document.',
          },
          relatedRegulations: [],
        }
      }
      
      return analyzeTextDocument(extractedText, fileName)
    } catch (error) {
      return {
        documentType: 'Document Processing Failed',
        category: 'Uncategorized',
        confidence: 0,
        extractedData: {
          fileName,
          error: error instanceof Error ? error.message : 'Failed to process document',
        },
        relatedRegulations: [],
      }
    }
  }
  else {
    // Unsupported file type
    return {
      documentType: 'Unsupported File Type',
      category: 'Uncategorized',
      confidence: 0,
      extractedData: {
        fileName,
        mimeType,
        error: 'Supported formats: Images (PNG, JPG, WEBP), PDF, DOCX',
      },
      relatedRegulations: [],
    }
  }
}