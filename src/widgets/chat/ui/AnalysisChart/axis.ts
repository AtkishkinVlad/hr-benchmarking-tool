/**
Утилиты построения оси графика (вынесены из AnalysisChart для react-refresh).
*/

const NICE_STEPS = [1, 2, 2.5, 5, 10]

function niceStep(raw: number): number {
  const base = 10 ** Math.floor(Math.log10(raw))
  const f = raw / base
  return (NICE_STEPS.find((s) => f <= s) ?? 10) * base
}

const round = (x: number) => Number(x.toFixed(10))

export function buildAxis(max: number, targetTicks = 5): { max: number; ticks: number[] } {
  if (!(max > 0)) {return { max: 1, ticks: [0, 1] }}
  const step = niceStep(max / targetTicks)
  const count = Math.ceil(max / step - 1e-9)
  return {
    max: round(count * step),
    ticks: Array.from({ length: count + 1 }, (_, index) => round(index * step)),
  }
}
