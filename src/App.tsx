import { useState } from 'react'
import { UploadZone } from './components/UploadZone'
import { SheetPreview } from './components/SheetPreview'
import { parseExcelFile, ExcelParseError, type ParsedWorkbook } from './lib/excel'
import { buildPdf, downloadPdf } from './lib/pdf'

type Status = 'idle' | 'parsing' | 'ready' | 'converting' | 'done' | 'error'

function App() {
  const [status, setStatus] = useState<Status>('idle')
  const [workbook, setWorkbook] = useState<ParsedWorkbook | null>(null)
  const [activeSheet, setActiveSheet] = useState<string>('')
  const [selectedSheets, setSelectedSheets] = useState<Set<string>>(new Set())
  const [errorMessage, setErrorMessage] = useState('')

  async function handleFileSelected(file: File) {
    setStatus('parsing')
    setErrorMessage('')
    try {
      const parsed = await parseExcelFile(file)
      setWorkbook(parsed)
      setActiveSheet(parsed.sheets[0].name)
      setSelectedSheets(new Set([parsed.sheets[0].name]))
      setStatus('ready')
    } catch (err) {
      const message =
        err instanceof ExcelParseError ? err.message : 'Ocurrió un error inesperado al leer el archivo.'
      setErrorMessage(message)
      setWorkbook(null)
      setStatus('error')
    }
  }

  function handleReset() {
    setWorkbook(null)
    setActiveSheet('')
    setSelectedSheets(new Set())
    setErrorMessage('')
    setStatus('idle')
  }

  function handleToggleSheet(name: string) {
    setSelectedSheets((prev) => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
  }

  function handleSelectAllSheets() {
    if (!workbook) return
    setSelectedSheets(new Set(workbook.sheets.map((s) => s.name)))
  }

  async function handleConvert() {
    if (!workbook) return
    const sheetsToConvert =
      workbook.sheets.length > 1
        ? workbook.sheets.filter((s) => selectedSheets.has(s.name))
        : workbook.sheets
    if (!sheetsToConvert.length) return

    setStatus('converting')
    try {
      const blob = buildPdf(sheetsToConvert, workbook.fileName)
      const pdfName = workbook.fileName.replace(/\.(xlsx|xls)$/i, '') + '.pdf'
      downloadPdf(blob, pdfName)
      setStatus('done')
    } catch {
      setErrorMessage('No se pudo generar el PDF. Inténtalo de nuevo.')
      setStatus('error')
    }
  }

  return (
    <div className="app">
      <header className="app__header">
        <h1>Excel a PDF</h1>
        <p>Sube tu archivo Excel, previsualízalo y descárgalo convertido a PDF.</p>
      </header>

      <main className="app__main">
        {status === 'idle' && <UploadZone onFileSelected={handleFileSelected} />}

        {status === 'parsing' && (
          <div className="status-panel">
            <div className="spinner" aria-hidden="true" />
            <p>Leyendo el archivo…</p>
          </div>
        )}

        {status === 'error' && (
          <div className="status-panel status-panel--error">
            <p>{errorMessage}</p>
            <button className="btn btn--secondary" onClick={handleReset} type="button">
              Intentar con otro archivo
            </button>
          </div>
        )}

        {(status === 'ready' || status === 'converting' || status === 'done') && workbook && (
          <div className="workspace">
            <div className="workspace__file">
              <span className="workspace__file-name">{workbook.fileName}</span>
              <button className="btn btn--link" onClick={handleReset} type="button">
                Cambiar archivo
              </button>
            </div>

            <SheetPreview
              sheets={workbook.sheets}
              activeSheet={activeSheet}
              onSelectSheet={setActiveSheet}
              selectedSheets={selectedSheets}
              onToggleSheet={handleToggleSheet}
            />

            {workbook.sheets.length > 1 && (
              <div className="scope-picker">
                <div className="scope-picker__header">
                  <span>{selectedSheets.size} de {workbook.sheets.length} hojas seleccionadas para el PDF</span>
                  <button className="btn btn--link" onClick={handleSelectAllSheets} type="button">
                    Seleccionar todas
                  </button>
                </div>
                {selectedSheets.size === 0 && (
                  <p className="scope-picker__hint">Marca al menos una hoja para poder convertir.</p>
                )}
              </div>
            )}

            <div className="workspace__actions">
              <button
                className="btn btn--primary"
                onClick={handleConvert}
                disabled={status === 'converting' || (workbook.sheets.length > 1 && selectedSheets.size === 0)}
                type="button"
              >
                {status === 'converting'
                  ? 'Generando PDF…'
                  : selectedSheets.size > 1
                    ? `Convertir ${selectedSheets.size} hojas y descargar PDF`
                    : 'Convertir y descargar PDF'}
              </button>
              {status === 'done' && <span className="workspace__success">✓ PDF descargado</span>}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default App
