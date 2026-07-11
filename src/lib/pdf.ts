import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { SheetData } from './excel'

const MAX_COLUMNS_LANDSCAPE = 6

export function buildPdf(sheets: SheetData[], sourceFileName: string): Blob {
  const title = sourceFileName.replace(/\.(xlsx|xls)$/i, '')
  let doc: jsPDF | null = null

  sheets.forEach((sheet) => {
    const [header, ...body] = sheet.rows
    const columnCount = header?.length ?? 0
    const orientation = columnCount > MAX_COLUMNS_LANDSCAPE ? 'landscape' : 'portrait'

    if (!doc) {
      doc = new jsPDF({ orientation, unit: 'pt', format: 'a4' })
    } else {
      doc.addPage('a4', orientation)
    }

    doc.setFontSize(14)
    doc.text(`${title} — ${sheet.name}`, 40, 30)

    autoTable(doc, {
      head: header ? [header.map((cell) => String(cell))] : undefined,
      body: body.map((row) => row.map((cell) => (cell == null ? '' : String(cell)))),
      startY: 45,
      styles: { fontSize: 8, cellPadding: 4, overflow: 'linebreak' },
      headStyles: { fillColor: [22, 163, 74] },
      margin: { left: 30, right: 30 },
    })
  })

  return doc!.output('blob')
}

export function downloadPdf(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
