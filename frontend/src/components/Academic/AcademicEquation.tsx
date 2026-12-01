import React from 'react'

interface AcademicEquationProps {
  label: string
  formula: string
  equationNumber?: number | string
}

/**
 * Renders mathematical expressions in textbook-quality serif typography,
 * strictly avoiding monospace code blocks or code syntax.
 */
export function AcademicEquation({ label, formula, equationNumber }: AcademicEquationProps) {
  // Convert standard LaTeX notations to clean mathematical Unicode / HTML
  const formatMath = (raw: string) => {
    return raw
      .replace(/\\cdot/g, '·')
      .replace(/\\times/g, '×')
      .replace(/\\pi/g, 'π')
      .replace(/\\tau/g, 'τ')
      .replace(/\\delta/g, 'δ')
      .replace(/\\Delta/g, 'Δ')
      .replace(/\\phi/g, 'ϕ')
      .replace(/\\sigma/g, 'σ')
      .replace(/\\cos/g, 'cos')
      .replace(/\\sin/g, 'sin')
      .replace(/\\int_0\^\{T_b\}/g, '∫₀^{Tb}')
      .replace(/\\int_\{-\\infty\}\^t/g, '∫_{-∞}^{t}')
      .replace(/\\int/g, '∫')
      .replace(/\\sum_\{k=-\\infty\}\^\{\\infty\}/g, '∑_{k=-∞}^{∞}')
      .replace(/\\sum_k/g, '∑ₖ')
      .replace(/\\sum/g, '∑')
      .replace(/\\approx/g, '≈')
      .replace(/\\ge/g, '≥')
      .replace(/\\le/g, '≤')
      .replace(/\\quad/g, '   ')
      .replace(/\\to/g, '→')
      .replace(/\\pm/g, '±')
      .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
      .replace(/\\text\{([^}]+)\}/g, '$1')
      .replace(/\\hat\{([^}]+)\}/g, '$1̂')
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1 / $2)')
      .replace(/\\begin\{cases\}[\s\S]*?\\end\{cases\}/g, (match) => {
        return match
          .replace(/\\begin\{cases\}|\\end\{cases\}/g, '')
          .replace(/\\\\/g, '  |  ')
          .replace(/&/g, ' ')
          .replace(/\\text\{([^}]+)\}/g, '$1')
          .trim()
      })
      .replace(/\\/g, '')
  }

  const cleanFormula = formatMath(formula)

  return (
    <div className="my-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between rounded border-l-2 border-black bg-gray-50/70 px-3.5 py-2">
      <div className="flex flex-col">
        <span className="font-serif text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
          {label}
        </span>
        <span className="font-serif text-[14px] italic text-gray-950 font-medium tracking-wide mt-0.5">
          {cleanFormula}
        </span>
      </div>
      {equationNumber !== undefined && (
        <span className="font-serif text-[12px] text-gray-400 font-semibold mt-1 sm:mt-0">
          (Eq. {equationNumber})
        </span>
      )}
    </div>
  )
}
