export function UrduArtwork({ className = '' }: { className?: string }) {
  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-gradient-to-br from-[#FDF2F8] via-[#FAF5FF] to-[#F5E1F7] flex items-center justify-center ${className}`}
      aria-label="Watercolor-style calligraphy desk illustration for Urdu"
    >
      <svg
        viewBox="0 0 400 300"
        className="w-full h-full"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="urGlow" cx="50%" cy="40%" r="55%">
            <stop offset="0%" stopColor="#FBCFE8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#EDE9FE" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="urBook" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFDF9" />
            <stop offset="100%" stopColor="#F7EEF5" />
          </linearGradient>
          <linearGradient id="urInk" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#4C1D95" />
          </linearGradient>
        </defs>

        <rect width="400" height="300" fill="url(#urGlow)" />

        {/* Subtle arched frame reminiscent of classic Urdu poetry pages */}
        <path
          d="M 48 258 L 48 110 Q 48 34 200 34 Q 352 34 352 110 L 352 258 Z"
          fill="none"
          stroke="#E9D5FF"
          strokeWidth="1.8"
          strokeDasharray="5 5"
        />

        {/* Open cream notebook */}
        <g transform="translate(88, 128) rotate(-4)">
          <rect x="0" y="0" width="212" height="122" rx="10" fill="#E9D5FF" opacity="0.55" transform="translate(4, 6)" />
          <rect x="0" y="0" width="106" height="120" rx="8" fill="url(#urBook)" stroke="#D8B4FE" strokeWidth="1.5" />
          <rect x="106" y="0" width="106" height="120" rx="8" fill="url(#urBook)" stroke="#D8B4FE" strokeWidth="1.5" />
          <line x1="106" y1="6" x2="106" y2="114" stroke="#C084FC" strokeWidth="1.5" />
          {/* Decorative ruled lines */}
          <line x1="20" y1="30" x2="88" y2="30" stroke="#F0ABFC" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="20" y1="50" x2="88" y2="50" stroke="#E9D5FF" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="20" y1="70" x2="72" y2="70" stroke="#E9D5FF" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="124" y1="30" x2="192" y2="30" stroke="#F9A8D4" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="124" y1="50" x2="192" y2="50" stroke="#FBCFE8" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="124" y1="70" x2="178" y2="70" stroke="#FBCFE8" strokeWidth="1.4" strokeLinecap="round" />
          {/* Ribbon bookmark */}
          <path d="M 101 0 L 111 0 L 111 104 L 106 96 L 101 104 Z" fill="#DB2777" opacity="0.85" />
        </g>

        {/* Purple glass inkpot */}
        <g transform="translate(278, 86)">
          <rect x="14" y="0" width="22" height="10" rx="3" fill="#B4823E" />
          <rect x="11" y="10" width="28" height="7" rx="2" fill="#E9D5FF" stroke="#7C3AED" strokeWidth="1.2" />
          <path
            d="M 12 17 L 38 17 L 48 48 Q 48 56 38 56 L 12 56 Q 2 56 2 48 Z"
            fill="url(#urInk)"
          />
          <path d="M 11 25 L 8 44" stroke="#DDD6FE" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
        </g>

        {/* Calligraphy reed pen (qalam) */}
        <g transform="translate(115, 76) rotate(22)">
          <path d="M 0 12 L 154 6 L 168 11 L 154 16 L 0 16 Z" fill="#C48F5A" stroke="#78350F" strokeWidth="1" />
          <path d="M 154 6 L 172 11 L 154 16 Z" fill="#4C1D95" />
          <line x1="20" y1="12" x2="146" y2="10" stroke="#FDE68A" strokeWidth="1" opacity="0.65" />
        </g>

        {/* Floating pink rose petals */}
        <g fill="#F472B6" opacity="0.72">
          <ellipse cx="78" cy="112" rx="11" ry="6" transform="rotate(-28 78 112)" />
          <ellipse cx="66" cy="176" rx="8" ry="5" transform="rotate(35 66 176)" fill="#F9A8D4" />
          <ellipse cx="326" cy="198" rx="10" ry="6" transform="rotate(-18 326 198)" />
          <ellipse cx="304" cy="222" rx="7" ry="4.5" transform="rotate(42 304 222)" fill="#EC4899" />
          <ellipse cx="144" cy="54" rx="7" ry="4" transform="rotate(14 144 54)" fill="#E879F9" />
        </g>
        <text
          x="198"
          y="96"
          textAnchor="middle"
          fill="#6D28D9"
          fontSize="26"
          fontFamily="Noto Nastaliq Urdu, serif"
          opacity="0.82"
        >
          اردو ادب
        </text>
      </svg>
    </div>
  );
}
