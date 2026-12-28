// Decorative line drawing of the Mumbai waterfront.
import { memo } from 'react'

function Skyline() {
  return (
    <svg
      className="sky"
      aria-hidden="true"
      viewBox="0 0 520 240"
      fill="none"
      stroke="#99bbed"
      strokeWidth="1.1"
      strokeLinejoin="round"
    >
      <defs>
        <pattern id="glass" width="7" height="9" patternUnits="userSpaceOnUse">
          <path d="M0 0H7V9" stroke="#b7d2f8" />
        </pattern>
        <pattern id="lines" width="6" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 0H6" stroke="#9dbfee" />
        </pattern>
      </defs>
      <g opacity=".67">
        <path d="M60 83h22a10 10 0 0 1 18-5 7 7 0 0 1 12 5h25M329 55h25a14 14 0 0 1 25-6 9 9 0 0 1 14 6h15M166 45h15m5 0h14" />
        {[
          [47, 33, 23],
          [74, 47, 35],
          [149, 57, 29],
          [188, 81, 37],
          [218, 63, 21],
          [263, 110, 39],
          [315, 86, 39],
          [389, 104, 27],
          [444, 149, 54],
          [500, 109, 20],
        ].map(([x, h, w]) => (
          <rect key={x} x={x} y={208 - h} width={w} height={h} fill="url(#lines)" />
        ))}
      </g>
      <g fill="#e6f1ff">
        {[
          [174, 104, 34],
          [210, 158, 40],
          [251, 133, 31],
          [290, 92, 30],
          [409, 173, 36],
          [465, 122, 43],
        ].map(([x, h, w]) => (
          <g key={x} transform={`translate(${x} ${208 - h})`}>
            <path d={`M0 0l${w} -10v${h + 10}H0Z`} />
            <rect y="2" width={w} height={h - 2} fill="url(#glass)" />
            <path d={`M${w * 0.73} -7V${h}m-3 0V-6`} />
          </g>
        ))}
        <path d="M220 47V35h21v7m-8-7V18M424 31V18h15v9" />
        <path d="M275 207v-55h10v-17h14v17h11v-11h52v11h11v-17h14v17h10v55Z" />
        <path d="M284 135q0-12 8-14 8 2 8 14Zm88 0q0-12 8-14 8 2 8 14Zm-80-14v-6m88 6v-6M308 140h56v6h-56zM275 157h122M275 162h122M307 151v56m58-56v56M315 207v-40h42v40" />
        <path d="M320 207v-17q0-12 16-19 16 7 16 19v17M284 206v-19q8-14 16 0v19m72 0v-19q8-14 16 0v19M272 201h125" />
        {Array.from({ length: 15 }, (_, i) => 281 + 8 * i).map((left) => (
          <path key={left} d={`M${left} 153v-4`} />
        ))}
      </g>
      <path d="M0 191h272v6H0M24 197v11m46-11v11m92-11v11m66-11v11M0 208h520M16 215h170m18 0h182m17 0h99M61 221h50m22 0h99m110 0h92m-184 8h83m-213 2h66" />
      {[107, 129].map((x) => (
        <g key={x}>
          {Array.from(
            { length: 8 },
            (_, i) => `M${x - 10 * i} 191L${x} ${151 - i * 6}L${x + 10 * i} 191`,
          ).map((path) => (
            <path key={path} d={path} />
          ))}
          <path fill="#d2e6ff" d={`M${x - 5} 191l4-98h2l4 98Z`} />
        </g>
      ))}
    </svg>
  )
}

export default memo(Skyline)
