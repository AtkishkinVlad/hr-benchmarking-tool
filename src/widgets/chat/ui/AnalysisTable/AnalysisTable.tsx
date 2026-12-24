import type { CellValue, TableColumn, TableData } from '@/entities/conversation'
import { cx } from '@/shared/lib'
import styles from './AnalysisTable.module.css'

function formatCell(v: CellValue | undefined): string {
  if (v == null || v === '') {
    return '—'
  }
  if (typeof v === 'number') {
    return v.toLocaleString('ru-RU')
  }
  return v
}

const alignClass = (col: TableColumn, index: number) => {
  const align = col.align ?? (index === 0 ? 'left' : 'right')
  return styles[align]
}

export default function AnalysisTable({ table }: { table: TableData }) {
  return (
    <div className={styles.wrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            {table.columns.map((col, index) => (
              <th key={col.key} className={alignClass(col, index)}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.id} className={cx(row.highlight && styles.highlight)}>
              {table.columns.map((col, index) => (
                <td key={col.key} className={cx(alignClass(col, index), row.highlight && col.accent && styles.accent)}>
                  {formatCell(row.cells[col.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
