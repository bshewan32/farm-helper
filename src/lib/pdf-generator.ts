// src/lib/pdf-generator.ts
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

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

export function generateChemicalLogPDF(
  farmName: string,
  applications: ChemicalApplication[],
  farmDetails?: {
    location?: string
    operatorName?: string
  }
) {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 15
  
  // Header
  doc.setFillColor(34, 139, 34) // Green header
  doc.rect(0, 0, pageWidth, 35, 'F')
  
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(20)
  doc.setFont('helvetica', 'bold')
  doc.text('AGRICULTURAL CHEMICAL USAGE LOG', pageWidth / 2, 15, { align: 'center' })
  
  doc.setFontSize(12)
  doc.setFont('helvetica', 'normal')
  doc.text('AgVet Chemical Records - Compliance Document', pageWidth / 2, 25, { align: 'center' })
  
  // Reset text color
  doc.setTextColor(0, 0, 0)
  
  // Farm Details Section
  let yPos = 45
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('Farm Details', margin, yPos)
  
  yPos += 8
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(`Farm Name: ${farmName}`, margin, yPos)
  
  if (farmDetails?.location) {
    yPos += 6
    doc.text(`Location: ${farmDetails.location}`, margin, yPos)
  }
  
  yPos += 6
  doc.text(`Report Generated: ${new Date().toLocaleDateString('en-AU', { 
    day: '2-digit', 
    month: 'long', 
    year: 'numeric' 
  })}`, margin, yPos)
  
  if (farmDetails?.operatorName) {
    yPos += 6
    doc.text(`Primary Operator: ${farmDetails.operatorName}`, margin, yPos)
  }
  
  // Applications Table
  yPos += 15
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('Chemical Applications', margin, yPos)
  
  yPos += 5
  
  // Prepare table data
  const tableData = applications.map((app, index) => [
    (index + 1).toString(),
    new Date(app.date).toLocaleDateString('en-AU', { day: '2-digit', month: 'short', year: 'numeric' }),
    app.chemicalName,
    app.activeIngredient,
    `${app.quantity} ${app.unit}`,
    app.paddock,
    app.applicationMethod,
    app.weatherConditions,
    app.withholdingPeriod || 'N/A',
    app.apvmaNumber || 'N/A',
    app.operator
  ])
  
  autoTable(doc, {
    startY: yPos,
    head: [[
      '#',
      'Date',
      'Chemical Name',
      'Active Ingredient',
      'Quantity',
      'Location',
      'Method',
      'Weather',
      'WHP',
      'APVMA',
      'Operator'
    ]],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [34, 139, 34],
      textColor: 255,
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'center'
    },
    bodyStyles: {
      fontSize: 8,
      cellPadding: 3
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 20 },
      2: { cellWidth: 25 },
      3: { cellWidth: 22 },
      4: { cellWidth: 15 },
      5: { cellWidth: 20 },
      6: { cellWidth: 22 },
      7: { cellWidth: 20 },
      8: { cellWidth: 12 },
      9: { cellWidth: 15 },
      10: { cellWidth: 20 }
    },
    margin: { left: margin, right: margin },
    didDrawPage: (data) => {
      // Footer on each page
      const pageCount = (doc as any).internal.getNumberOfPages()
      const currentPage = (doc as any).internal.getCurrentPageInfo().pageNumber
      
      doc.setFontSize(8)
      doc.setTextColor(128, 128, 128)
      doc.text(
        `Page ${currentPage} of ${pageCount}`,
        pageWidth / 2,
        doc.internal.pageSize.getHeight() - 10,
        { align: 'center' }
      )
    }
  })
  
  // Get final Y position after table
  const finalY = (doc as any).lastAutoTable.finalY + 15
  
  // Add new page if needed for certification section
  if (finalY > doc.internal.pageSize.getHeight() - 70) {
    doc.addPage()
    yPos = 20
  } else {
    yPos = finalY
  }
  
  // Compliance Statement
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.text('Compliance Statement', margin, yPos)
  
  yPos += 7
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  const complianceText = 'This document has been prepared in accordance with the Agricultural and Veterinary Chemicals Code Act 1994 and relevant state regulations. All chemical applications have been recorded as required by law. Records must be retained for a minimum of 2 years from the date of application.'
  
  const splitText = doc.splitTextToSize(complianceText, pageWidth - (margin * 2))
  doc.text(splitText, margin, yPos)
  
  yPos += (splitText.length * 5) + 10
  
  // Signature Section
  doc.setDrawColor(200, 200, 200)
  doc.line(margin, yPos, margin + 60, yPos)
  doc.line(pageWidth - margin - 60, yPos, pageWidth - margin, yPos)
  
  yPos += 5
  doc.setFontSize(9)
  doc.text('Signature', margin, yPos)
  doc.text('Date', pageWidth - margin - 60, yPos)
  
  yPos += 8
  doc.setFontSize(8)
  doc.setTextColor(128, 128, 128)
  doc.text('(Farm Manager/Operator)', margin, yPos)
  
  // Save the PDF
  const fileName = `Chemical-Usage-Log-${farmName.replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.pdf`
  doc.save(fileName)
}

// src/lib/pdf-generator.ts - ADD THIS FUNCTION to your existing file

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

export function generateLivestockMovementPDF(
  farmName: string,
  movements: LivestockMovement[],
  farmDetails?: {
    pic?: string
    location?: string
    operatorName?: string
  }
) {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 15
  
  // Header
  doc.setFillColor(41, 98, 255) // Blue header for livestock
  doc.rect(0, 0, pageWidth, 35, 'F')
  
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(20)
  doc.setFont('helvetica', 'bold')
  doc.text('LIVESTOCK MOVEMENT RECORD', pageWidth / 2, 15, { align: 'center' })
  
  doc.setFontSize(12)
  doc.setFont('helvetica', 'normal')
  doc.text('NLIS Compliance Document - National Livestock Identification System', pageWidth / 2, 25, { align: 'center' })
  
  // Reset text color
  doc.setTextColor(0, 0, 0)
  
  // Property Details Section
  let yPos = 45
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('Property Details', margin, yPos)
  
  yPos += 8
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(`Property Name: ${farmName}`, margin, yPos)
  
  if (farmDetails?.pic) {
    yPos += 6
    doc.text(`PIC (Property Identification Code): ${farmDetails.pic}`, margin, yPos)
  }
  
  if (farmDetails?.location) {
    yPos += 6
    doc.text(`Location: ${farmDetails.location}`, margin, yPos)
  }
  
  yPos += 6
  doc.text(`Record Generated: ${new Date().toLocaleDateString('en-AU', { 
    day: '2-digit', 
    month: 'long', 
    year: 'numeric' 
  })}`, margin, yPos)
  
  if (farmDetails?.operatorName) {
    yPos += 6
    doc.text(`Property Manager: ${farmDetails.operatorName}`, margin, yPos)
  }
  
  // Movement Records
  yPos += 15
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('Movement Records', margin, yPos)
  
  // Process each movement on a new page for clarity
  movements.forEach((movement, index) => {
    if (index > 0) {
      doc.addPage()
      yPos = 20
    } else {
      yPos += 10
    }
    
    // Movement header
    doc.setFillColor(240, 240, 240)
    doc.rect(margin, yPos - 5, pageWidth - (margin * 2), 8, 'F')
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text(`Movement #${index + 1} - ${new Date(movement.movementDate).toLocaleDateString('en-AU')}`, margin + 2, yPos)
    
    yPos += 12
    
    // Movement Details Table
    const movementData = [
      ['Movement Date:', new Date(movement.movementDate).toLocaleDateString('en-AU', { day: '2-digit', month: 'long', year: 'numeric' })],
      ['Species:', movement.species],
      ['Number of Animals:', movement.numberOfAnimals],
      ['Animal Category:', movement.animalCategory || 'N/A'],
      ['Movement Reason:', movement.movementReason],
    ]
    
    autoTable(doc, {
      startY: yPos,
      body: movementData,
      theme: 'plain',
      styles: {
        fontSize: 10,
        cellPadding: 3,
      },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 50 },
        1: { cellWidth: 130 }
      },
      margin: { left: margin }
    })
    
    yPos = (doc as any).lastAutoTable.finalY + 10
    
    // Source Property
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text('Source Property (From)', margin, yPos)
    yPos += 6
    
    const sourceData = [
      ['Property Name:', movement.sourceProperty],
      ['PIC:', movement.sourcePIC],
      ['Consignor:', movement.consignor],
    ]
    
    autoTable(doc, {
      startY: yPos,
      body: sourceData,
      theme: 'plain',
      styles: {
        fontSize: 9,
        cellPadding: 2,
      },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 45 },
        1: { cellWidth: 130 }
      },
      margin: { left: margin + 5 }
    })
    
    yPos = (doc as any).lastAutoTable.finalY + 8
    
    // Destination Property
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text('Destination Property (To)', margin, yPos)
    yPos += 6
    
    const destData = [
      ['Property Name:', movement.destinationProperty],
      ['PIC:', movement.destinationPIC],
      ['Consignee:', movement.consignee],
    ]
    
    autoTable(doc, {
      startY: yPos,
      body: destData,
      theme: 'plain',
      styles: {
        fontSize: 9,
        cellPadding: 2,
      },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 45 },
        1: { cellWidth: 130 }
      },
      margin: { left: margin + 5 }
    })
    
    yPos = (doc as any).lastAutoTable.finalY + 8
    
    // Transport Details
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text('Transport Details', margin, yPos)
    yPos += 6
    
    const transportData = [
      ['Transporter Name:', movement.transporterName],
      ['Vehicle Registration:', movement.vehicleRegistration],
      ['NLIS Devices/Tags:', movement.nlisDevices || 'See attached documentation'],
    ]
    
    autoTable(doc, {
      startY: yPos,
      body: transportData,
      theme: 'plain',
      styles: {
        fontSize: 9,
        cellPadding: 2,
      },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 50 },
        1: { cellWidth: 125 }
      },
      margin: { left: margin + 5 }
    })
    
    yPos = (doc as any).lastAutoTable.finalY + 8
    
    // Health Declaration
    if (movement.healthDeclaration) {
      doc.setFontSize(11)
      doc.setFont('helvetica', 'bold')
      doc.text('Health Declaration', margin, yPos)
      yPos += 6
      
      doc.setFontSize(9)
      doc.setFont('helvetica', 'normal')
      const healthText = doc.splitTextToSize(movement.healthDeclaration, pageWidth - (margin * 2) - 10)
      doc.text(healthText, margin + 5, yPos)
      yPos += (healthText.length * 5) + 8
    }
    
    // Signature Section
    yPos += 5
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.text('Certification', margin, yPos)
    yPos += 6
    
    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    const certText = 'I certify that the information provided in this movement record is true and accurate to the best of my knowledge.'
    const splitCert = doc.splitTextToSize(certText, pageWidth - (margin * 2))
    doc.text(splitCert, margin, yPos)
    yPos += (splitCert.length * 4) + 8
    
    // Signature lines
    doc.setDrawColor(200, 200, 200)
    doc.line(margin, yPos, margin + 70, yPos)
    doc.line(pageWidth - margin - 70, yPos, pageWidth - margin, yPos)
    
    yPos += 5
    doc.setFontSize(8)
    doc.text('Consignor Signature', margin, yPos)
    doc.text('Consignee Signature', pageWidth - margin - 70, yPos)
    
    yPos += 5
    doc.line(margin, yPos, margin + 70, yPos)
    doc.line(pageWidth - margin - 70, yPos, pageWidth - margin, yPos)
    
    yPos += 5
    doc.text('Date', margin, yPos)
    doc.text('Date', pageWidth - margin - 70, yPos)
    
    // Footer
    const pageCount = (doc as any).internal.getNumberOfPages()
    const currentPage = (doc as any).internal.getCurrentPageInfo().pageNumber
    
    doc.setFontSize(8)
    doc.setTextColor(128, 128, 128)
    doc.text(
      `Page ${currentPage} of ${pageCount} | Movement ${index + 1} of ${movements.length}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: 'center' }
    )
    doc.setTextColor(0, 0, 0)
  })
  
  // Add final compliance page
  doc.addPage()
  yPos = 20
  
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('NLIS Compliance Information', margin, yPos)
  
  yPos += 10
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  
  const complianceInfo = [
    'This document has been prepared in accordance with the National Livestock Identification System (NLIS) requirements.',
    '',
    'Key Requirements:',
    '• All livestock movements must be recorded within the prescribed timeframes',
    '• Cattle movements must be reported to the NLIS database within 7 days',
    '• Sheep and goat movements must comply with state-specific requirements',
    '• Movement records must be retained for a minimum of 7 years',
    '• All animals must be identified with approved NLIS devices',
    '',
    'For more information, visit: www.nlis.com.au',
    '',
    'This record must be kept on file and made available to inspectors upon request.'
  ]
  
  complianceInfo.forEach(line => {
    const splitLine = doc.splitTextToSize(line, pageWidth - (margin * 2))
    doc.text(splitLine, margin, yPos)
    yPos += (splitLine.length * 5) + 2
  })
  
  // Save the PDF
  const fileName = `Livestock-Movement-Record-${farmName.replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.pdf`
  doc.save(fileName)
}