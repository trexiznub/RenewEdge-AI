import { useEffect, useRef, useState } from 'react'

/** Counts smoothly from the previous value to the new one. */
export default function AnimatedNumber({ value, decimals = 0, prefix = '', suffix = '', duration = 900 }) {
  const [shown, setShown] = useState(0)
  const from = useRef(0)
  useEffect(() => {
    if (value == null || Number.isNaN(Number(value))) return undefined
    const start = performance.now(), a = from.current, b = Number(value)
    let raf
    const step = (t) => {
      const p = Math.min(1, (t - start) / duration)
      const v = a + (b - a) * (1 - Math.pow(1 - p, 3))
      setShown(v)
      if (p < 1) raf = requestAnimationFrame(step)
      else from.current = b
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value, duration])
  if (value == null || Number.isNaN(Number(value))) return <span>—</span>
  return <span className="num">{prefix}{shown.toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{suffix}</span>
}
