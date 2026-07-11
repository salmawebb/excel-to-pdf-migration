import * as XLSX from 'xlsx'

export type SheetData = {
  name: string
  rows: unknown[][]
}

export type ParsedWorkbook = {
  fileName: string
  sheets: SheetData[]
}

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024

export class ExcelParseError extends Error {}

export async function parseExcelFile(file: File): Promise<ParsedWorkbook> {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new ExcelParseError('El archivo supera el tamaño máximo permitido (15 MB).')
  }

  const validExtensions = ['.xlsx', '.xls']
  const hasValidExtension = validExtensions.some((ext) =>
    file.name.toLowerCase().endsWith(ext),
  )
  if (!hasValidExtension) {
    throw new ExcelParseError('Formato no soportado. Sube un archivo .xlsx o .xls.')
  }

  const buffer = await file.arrayBuffer()
  let workbook: XLSX.WorkBook
  try {
    workbook = XLSX.read(buffer, { type: 'array' })
  } catch {
    throw new ExcelParseError('No se pudo leer el archivo. ¿Está dañado o no es un Excel válido?')
  }

  if (!workbook.SheetNames.length) {
    throw new ExcelParseError('El archivo Excel no contiene hojas con datos.')
  }

  const sheets: SheetData[] = workbook.SheetNames.map((name) => {
    const worksheet = workbook.Sheets[name]
    const rows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
      header: 1,
      blankrows: false,
      defval: '',
    })
    return { name, rows }
  }).filter((sheet) => sheet.rows.length > 0)

  if (!sheets.length) {
    throw new ExcelParseError('El archivo Excel no contiene datos para convertir.')
  }

  return { fileName: file.name, sheets }
}
