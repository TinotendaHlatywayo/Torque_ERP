import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const WIDTH = 760
const HEIGHT = 260
const PADDING = { left: 58, right: 18, top: 18, bottom: 34 }

type LineSeries = {
  id: string
  label: string
  values: number[]
  stroke: string
  dashed?: boolean
}

type LineChartProps = {
  id: string
  title: string
  description?: string
  labels: string[]
  series: LineSeries[]
  band?: { lower: number[]; upper: number[] }
  unit?: string
}

function plotWidth() {
  return WIDTH - PADDING.left - PADDING.right
}

function plotHeight() {
  return HEIGHT - PADDING.top - PADDING.bottom
}

function compact(value: number) {
  const absolute = Math.abs(value)

  if (absolute >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}m`
  }

  if (absolute >= 1_000) {
    return `${(value / 1_000).toFixed(1)}k`
  }

  return value.toFixed(0)
}

function extent(values: number[]) {
  if (values.length === 0) {
    return { min: 0, max: 1 }
  }

  const min = Math.min(...values)
  const max = Math.max(...values)

  if (min === max) {
    return { min: min - 1, max: max + 1 }
  }

  return { min, max }
}

function xFor(index: number, count: number) {
  if (count <= 1) {
    return PADDING.left
  }

  return PADDING.left + (index / (count - 1)) * plotWidth()
}

function yFor(value: number, min: number, max: number) {
  return PADDING.top + ((max - value) / (max - min)) * plotHeight()
}

function pointsPath(values: number[], min: number, max: number) {
  return values
    .map((value, index) => `${index === 0 ? "M" : "L"} ${xFor(index, values.length).toFixed(2)} ${yFor(value, min, max).toFixed(2)}`)
    .join(" ")
}

function bandPath(band: { lower: number[]; upper: number[] }, min: number, max: number): string {
  if (band.lower.length === 0 || band.lower.length !== band.upper.length) {
    return ""
  }

  const count = band.upper.length
  const upper: string = band.upper
    .map((value, index) => `${index === 0 ? "M" : "L"} ${xFor(index, count).toFixed(2)} ${yFor(value, min, max).toFixed(2)}`)
    .join(" ")
  const lower: string = band.lower
    .map((_value, index) => {
      const position = band.lower.length - index - 1

      return `L ${xFor(position, count).toFixed(2)} ${yFor(band.lower[position], min, max).toFixed(2)}`
    })
    .join(" ")

  return `${upper} ${lower} Z`
}

function ChartDataTable({ labels, columns }: { labels: string[]; columns: Array<{ label: string; values: number[] }> }) {
  return (
    <details className="mt-4 text-sm">
      <summary className="cursor-pointer font-bold text-brand-ink">View chart data</summary>
      <div className="mt-3 max-h-64 overflow-auto">
        <table className="w-full border-collapse text-left text-xs">
          <caption className="sr-only">Chart data values</caption>
          <thead>
            <tr className="border-b border-brand-line">
              <th scope="col" className="p-2">Date</th>
              {columns.map((column) => <th key={column.label} scope="col" className="p-2">{column.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {labels.map((label, index) => (
              <tr key={label} className="border-b border-brand-line/60">
                <th scope="row" className="p-2 font-medium">{label}</th>
                {columns.map((column) => <td key={column.label} className="p-2">{column.values[index] ?? "—"}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

export function LineChart({ id, title, description, labels, series, band, unit }: LineChartProps) {
  const values = series.flatMap((item) => item.values)
  const bounds = extent([...values, ...(band?.lower ?? []), ...(band?.upper ?? [])])
  const ticks = Array.from({ length: 5 }, (_, index) => bounds.min + ((bounds.max - bounds.min) * index) / 4)
  const labelIndexes = [...new Set([0, Math.floor((labels.length - 1) / 2), Math.max(0, labels.length - 1)])]
  const tableColumns = series.map((item) => ({ label: item.label, values: item.values }))

  if (band) {
    tableColumns.push({ label: "Lower", values: band.lower }, { label: "Upper", values: band.upper })
  }

  return (
    <figure className="hairline-card rounded-xl p-5">
      <figcaption>
        <h3 className="font-display text-xl font-bold text-brand-ink">{title}</h3>
        {description ? <p className="mt-1 text-sm text-brand-muted">{description}</p> : null}
      </figcaption>
      <svg
        className="mt-4 h-auto w-full"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-labelledby={`${id}-title ${id}-desc`}
      >
        <title id={`${id}-title`}>{title}</title>
        <desc id={`${id}-desc`}>{description ?? "Time series chart"}</desc>
        {ticks.map((tick) => {
          const y = yFor(tick, bounds.min, bounds.max)

          return (
            <g key={tick}>
              <line x1={PADDING.left} x2={WIDTH - PADDING.right} y1={y} y2={y} stroke="#dad6cc" strokeDasharray="3 5" />
              <text x={PADDING.left - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#65716e">{compact(tick)}</text>
            </g>
          )
        })}
        {band ? <path d={bandPath(band, bounds.min, bounds.max)} fill="#e4572e" opacity="0.12" /> : null}
        {series.map((item) => (
          <path
            key={item.id}
            d={pointsPath(item.values, bounds.min, bounds.max)}
            fill="none"
            stroke={item.stroke}
            strokeWidth={item.dashed ? 2 : 2.6}
            strokeDasharray={item.dashed ? "6 5" : undefined}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
        {labelIndexes.map((index) => (
          <text key={index} x={xFor(index, labels.length)} y={HEIGHT - 8} textAnchor="middle" fontSize="11" fill="#65716e">
            {labels[index]}
          </text>
        ))}
      </svg>
      <div className="mt-3 flex flex-wrap gap-4 text-xs font-bold text-brand-muted">
        {series.map((item) => (
          <span key={item.id} className="inline-flex items-center gap-2">
            <span className="h-0.5 w-5" style={{ backgroundColor: item.stroke }} aria-hidden="true" />
            {item.label}
          </span>
        ))}
        {band ? <span className="inline-flex items-center gap-2"><span className="h-3 w-5 bg-brand-signal/20" aria-hidden="true" />80% interval</span> : null}
        {unit ? <span className="ml-auto">{unit}</span> : null}
      </div>
      <ChartDataTable labels={labels} columns={tableColumns} />
    </figure>
  )
}

type CashFlowChartProps = {
  id: string
  title: string
  description?: string
  labels: string[]
  values: number[]
  unit?: string
}

export function CashFlowChart({ id, title, description, labels, values, unit }: CashFlowChartProps) {
  const maxAbs = Math.max(1, ...values.map((value) => Math.abs(value)))
  const zero = PADDING.top + (maxAbs / (maxAbs * 2)) * plotHeight()

  return (
    <figure className="hairline-card rounded-xl p-5">
      <figcaption>
        <h3 className="font-display text-xl font-bold text-brand-ink">{title}</h3>
        {description ? <p className="mt-1 text-sm text-brand-muted">{description}</p> : null}
      </figcaption>
      <svg className="mt-4 h-auto w-full" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-labelledby={`${id}-title ${id}-desc`}>
        <title id={`${id}-title`}>{title}</title>
        <desc id={`${id}-desc`}>{description ?? "Daily net cash flow bar chart"}</desc>
        <line x1={PADDING.left} x2={WIDTH - PADDING.right} y1={zero} y2={zero} stroke="#10151a" strokeWidth="1.5" />
        <text x={PADDING.left - 8} y={zero + 4} textAnchor="end" fontSize="11" fill="#65716e">0</text>
        <text x={PADDING.left - 8} y={PADDING.top + 10} textAnchor="end" fontSize="11" fill="#65716e">+{compact(maxAbs)}</text>
        <text x={PADDING.left - 8} y={HEIGHT - PADDING.bottom} textAnchor="end" fontSize="11" fill="#65716e">-{compact(maxAbs)}</text>
        {values.map((value, index) => {
          const barWidth = Math.max(2, plotWidth() / Math.max(1, values.length) - 1)
          const height = (Math.abs(value) / maxAbs) * (plotHeight() / 2)
          const y = value >= 0 ? zero - height : zero

          return (
            <rect
              key={`${labels[index]}-${index}`}
              x={xFor(index, values.length) - barWidth / 2}
              y={y}
              width={barWidth}
              height={Math.max(1, height)}
              fill={value >= 0 ? "#0f7a69" : "#e4572e"}
            />
          )
        })}
        {[0, Math.floor((labels.length - 1) / 2), Math.max(0, labels.length - 1)].map((index) => (
          <text key={index} x={xFor(index, labels.length)} y={HEIGHT - 8} textAnchor="middle" fontSize="11" fill="#65716e">
            {labels[index]}
          </text>
        ))}
      </svg>
      <ChartDataTable labels={labels} columns={[{ label: "Net cash flow", values }]} />
      {unit ? <p className="mt-2 text-xs font-bold text-brand-muted">{unit}</p> : null}
    </figure>
  )
}

type BreakdownBarsProps = {
  title: string
  rows: Array<{ label: string; value: number; detail?: string }>
  emptyLabel: string
  formatValue: (value: number) => string
}

export function BreakdownBars({ title, rows, emptyLabel, formatValue }: BreakdownBarsProps) {
  const max = Math.max(0, ...rows.map((row) => row.value))

  return (
    <Card className="hairline-card">
      <CardHeader>
        <CardTitle className="text-lg font-bold text-brand-ink">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-brand-muted">{emptyLabel}</p>
        ) : (
          <ul className="space-y-4">
            {rows.map((row) => (
              <li key={row.label}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="font-bold text-brand-ink">{row.label}</span>
                  <span className="font-mono text-xs text-brand-muted">{formatValue(row.value)}{row.detail ? ` · ${row.detail}` : ""}</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded bg-brand-line/60">
                  <div className="h-2 rounded bg-brand-ink" style={{ width: `${max > 0 ? (row.value / max) * 100 : 0}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
