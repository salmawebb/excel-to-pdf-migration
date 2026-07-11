import type { SheetData } from '../lib/excel'

type SheetPreviewProps = {
  sheets: SheetData[]
  activeSheet: string
  onSelectSheet: (name: string) => void
}

const PREVIEW_ROW_LIMIT = 8

export function SheetPreview({ sheets, activeSheet, onSelectSheet }: SheetPreviewProps) {
  const sheet = sheets.find((s) => s.name === activeSheet) ?? sheets[0]
  const [header, ...body] = sheet.rows
  const previewRows = body.slice(0, PREVIEW_ROW_LIMIT)
  const hiddenRowCount = body.length - previewRows.length

  return (
    <div className="preview">
      {sheets.length > 1 && (
        <div className="preview__tabs">
          {sheets.map((s) => (
            <button
              key={s.name}
              className={`preview__tab ${s.name === sheet.name ? 'preview__tab--active' : ''}`}
              onClick={() => onSelectSheet(s.name)}
              type="button"
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      <div className="preview__table-wrap">
        <table className="preview__table">
          <thead>
            <tr>
              {(header ?? []).map((cell, i) => (
                <th key={i}>{String(cell)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {previewRows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex}>{cell == null ? '' : String(cell)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {hiddenRowCount > 0 && (
        <p className="preview__footnote">+ {hiddenRowCount} filas más en el PDF final</p>
      )}
    </div>
  )
}
