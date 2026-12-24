import type { ChartData } from '@/entities/conversation'
import { cx } from '@/shared/lib'
import { buildAxis } from './axis'
import styles from './AnalysisChart.module.css'

const NBSP = ' '
const SERIES_COLOR_COUNT = 4

function decimals(v: number): number {
  const s = String(v)
  const index = s.indexOf('.')
  return index === -1 ? 0 : Math.min(2, s.length - index - 1)
}

interface AnalysisChartProperties {
  chart: ChartData
}

export default function AnalysisChart({ chart }: AnalysisChartProperties) {
  const { series, categories, unit } = chart
  const values = categories
    .flatMap((c) => series.map((s) => c.values[s.key]))
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))

  const axis = buildAxis(Math.max(0, ...values))
  const digits = Math.max(0, ...values.map(decimals))
  const format = (v: number) =>
    `${v.toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits })}${unit ? NBSP + unit : ''}`
  const colorOf = (index: number) => styles[`s${index % SERIES_COLOR_COUNT}`]

  return (
    <figure className={styles.chart}>
      {chart.title && <figcaption className={styles.title}>{chart.title}</figcaption>}

      {series.length > 1 && (
        <ul className={styles.legend}>
          {series.map((s, index) => (
            <li key={s.key}>
              <span className={cx(styles.swatch, colorOf(index))} aria-hidden="true" />
              {s.label}
            </li>
          ))}
        </ul>
      )}

      <div className={styles.grid}>
        {categories.map((cat, ci) => (
          <div key={ci} className={styles.row}>
            <div className={styles.label}>{cat.label}</div>

            <div className={styles.lanes} aria-hidden="true">
              {series.map((s, si) => {
                const v = cat.values[s.key]
                const width = typeof v === 'number' ? Math.min(100, Math.max(0, (v / axis.max) * 100)) : 0
                return (
                  <div key={s.key} className={styles.lane}>
                    {width > 0 && <span className={cx(styles.bar, colorOf(si))} style={{ width: `${width}%` }} />}
                  </div>
                )
              })}
            </div>

            <div className={styles.values}>
              {series.map((s) => {
                const v = cat.values[s.key]
                return (
                  <div key={s.key} className={styles.lane}>
                    <span className={styles.srOnly}>{s.label}: </span>
                    {typeof v === 'number' ? format(v) : '—'}
                  </div>
                )
              })}
            </div>
          </div>
        ))}

        <div className={styles.axisRow} aria-hidden="true">
          <div />
          <div className={styles.axis}>
            {axis.ticks.map((t) => (
              <span key={t} className={styles.tick} style={{ left: `${(t / axis.max) * 100}%` }}>
                {t.toLocaleString('ru-RU')}
              </span>
            ))}
          </div>
          <div />
        </div>
      </div>
    </figure>
  )
}
