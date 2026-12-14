import type { PortraitVariant } from '../types';

interface SpecialistPortraitProps {
  variant: PortraitVariant;
  initials: string;
  size?: 'sm' | 'lg';
}

export function SpecialistPortrait({ variant, initials, size = 'lg' }: SpecialistPortraitProps) {
  const paletteByVariant: Record<
    PortraitVariant,
    { bg: string; accent: string; line: string; soft: string }
  > = {
    reem: {
      bg: 'from-[#2A1E22] via-[#1F171A] to-[#2F2327]',
      accent: '#C69C53',
      line: '#EFE2DC',
      soft: '#D9B982',
    },
    nora: {
      bg: 'from-[#F6ECE7] via-[#EFE2DC] to-[#E6D3C9]',
      accent: '#8E6B28',
      line: '#1F171A',
      soft: '#C69C53',
    },
    sara: {
      bg: 'from-[#251D20] via-[#34272B] to-[#1F171A]',
      accent: '#D8B372',
      line: '#FAF7F4',
      soft: '#C69C53',
    },
    lujain: {
      bg: 'from-[#EFE2DC] via-[#FAF7F4] to-[#E9D7CE]',
      accent: '#8E6B28',
      line: '#1F171A',
      soft: '#C69C53',
    },
  };

  const p = paletteByVariant[variant];
  const isDark = variant === 'reem' || variant === 'sara';

  if (size === 'sm') {
    return (
      <div
        className={`w-12 h-14 rounded-t-full rounded-b-lg bg-gradient-to-b ${p.bg} border border-[#C69C53]/45 flex flex-col items-center justify-center relative overflow-hidden shrink-0`}
      >
        <svg viewBox="0 0 80 96" className="w-full h-full" aria-hidden="true">
          <path
            d="M14 96 V38 C14 20 26 10 40 10 C54 10 66 20 66 38 V96"
            fill="none"
            stroke={p.accent}
            strokeWidth="1"
            opacity="0.55"
          />
          {variant === 'reem' && (
            <path
              d="M28 74 C24 52 30 34 40 30 C52 26 56 44 50 62 C47 71 53 79 56 86"
              fill="none"
              stroke={p.line}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          )}
          {variant === 'nora' && (
            <>
              <circle cx="40" cy="40" r="11" fill="none" stroke={p.line} strokeWidth="1.4" />
              <path
                d="M22 86 C26 64 54 64 58 86"
                fill="none"
                stroke={p.accent}
                strokeWidth="1.5"
              />
            </>
          )}
          {variant === 'sara' && (
            <>
              <path
                d="M40 28 C48 40 48 56 40 68 C32 56 32 40 40 28 Z"
                fill="none"
                stroke={p.line}
                strokeWidth="1.4"
              />
              <line x1="40" y1="26" x2="40" y2="76" stroke={p.accent} strokeWidth="1" />
            </>
          )}
          {variant === 'lujain' && (
            <>
              <circle cx="40" cy="44" r="9" fill="none" stroke={p.accent} strokeWidth="1.4" />
              <circle cx="40" cy="44" r="3" fill={p.accent} />
              <path
                d="M26 72 Q40 58 54 72"
                fill="none"
                stroke={p.line}
                strokeWidth="1.4"
              />
            </>
          )}
        </svg>
        <span
          className={`absolute bottom-1.5 text-[10px] font-semibold tracking-wide ${
            isDark ? 'text-[#FAF7F4]' : 'text-[#1F171A]'
          }`}
        >
          {initials}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`aspect-[3/4] w-full rounded-t-[160px] rounded-b-xl bg-gradient-to-b ${p.bg} border border-[#C69C53]/40 relative overflow-hidden flex items-center justify-center`}
    >
      <svg viewBox="0 0 240 320" className="w-full h-full" aria-hidden="true">
        {/* Inner architectural double arch */}
        <path
          d="M24 304 V116 C24 62 66 24 120 24 C174 24 216 62 216 116 V304"
          fill="none"
          stroke={p.accent}
          strokeWidth="1.1"
          opacity="0.65"
        />
        <path
          d="M36 304 V120 C36 74 73 38 120 38 C167 38 204 74 204 120 V304"
          fill="none"
          stroke={p.accent}
          strokeWidth="0.6"
          opacity="0.35"
        />

        {/* Individual Vogue-editorial fine-line silhouette per specialist */}
        {variant === 'reem' && (
          <g>
            {/* Flowing couture hair waves & golden comb motif */}
            <circle cx="120" cy="116" r="34" fill="none" stroke={p.accent} strokeWidth="0.8" opacity="0.4" />
            <path
              d="M96 108 C96 86 112 74 128 76 C146 78 152 94 147 112 C142 128 156 144 152 168 C148 192 160 214 148 242"
              fill="none"
              stroke={p.line}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M104 94 C88 112 86 142 96 168 C105 192 90 216 98 244"
              fill="none"
              stroke={p.line}
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d="M114 128 C122 154 114 184 126 216 C131 230 128 242 124 252"
              fill="none"
              stroke={p.accent}
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            {/* Delicate golden hairpin */}
            <path d="M138 98 L164 88 M142 104 L166 98" stroke={p.accent} strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="166" cy="87" r="3" fill={p.accent} />
          </g>
        )}

        {variant === 'nora' && (
          <g>
            {/* Bridal silk veil & couture facial profile motif */}
            <path
              d="M120 72 C92 94 74 148 70 248"
              fill="none"
              stroke={p.accent}
              strokeWidth="1.4"
              opacity="0.7"
            />
            <path
              d="M120 72 C148 94 166 148 170 248"
              fill="none"
              stroke={p.accent}
              strokeWidth="1.4"
              opacity="0.7"
            />
            <path
              d="M118 88 C102 88 94 104 96 122 C98 138 108 152 120 154 C132 152 142 138 144 122 C146 104 138 88 118 88 Z"
              fill="none"
              stroke={p.line}
              strokeWidth="1.8"
            />
            <path
              d="M106 118 Q112 114 116 118 M124 118 Q128 114 134 118"
              fill="none"
              stroke={p.line}
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d="M92 224 C98 188 142 188 148 224"
              fill="none"
              stroke={p.line}
              strokeWidth="1.6"
            />
            {/* Pearl tiara arc */}
            <path d="M102 84 Q120 72 138 84" fill="none" stroke={p.accent} strokeWidth="1.5" />
            <circle cx="120" cy="76" r="3.5" fill={p.accent} />
            <circle cx="110" cy="79" r="2" fill={p.accent} />
            <circle cx="130" cy="79" r="2" fill={p.accent} />
          </g>
        )}

        {variant === 'sara' && (
          <g>
            {/* Moroccan Hammam arch, botanical eucalyptus & steam veil */}
            <path
              d="M120 82 C144 114 144 164 120 198 C96 164 96 114 120 82 Z"
              fill="none"
              stroke={p.line}
              strokeWidth="1.7"
            />
            <line x1="120" y1="78" x2="120" y2="236" stroke={p.accent} strokeWidth="1.2" />
            <path
              d="M120 130 C138 122 152 126 160 114 M120 156 C102 148 88 152 80 140 M120 176 C138 170 150 174 158 164"
              fill="none"
              stroke={p.accent}
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            {/* Brass Hammam bowl silhouette */}
            <path
              d="M84 222 Q120 250 156 222 Z"
              fill="none"
              stroke={p.line}
              strokeWidth="1.6"
            />
          </g>
        )}

        {variant === 'lujain' && (
          <g>
            {/* 24K golden serum droplet, luminous lotus & pearl manicure arc */}
            <path
              d="M120 78 C134 106 146 124 146 144 C146 159 134 170 120 170 C106 170 94 159 94 144 C94 124 106 106 120 78 Z"
              fill="none"
              stroke={p.accent}
              strokeWidth="1.8"
            />
            <circle cx="120" cy="144" r="10" fill="none" stroke={p.line} strokeWidth="1.2" />
            <circle cx="120" cy="144" r="3.5" fill={p.accent} />
            <path
              d="M78 216 Q120 182 162 216 M92 232 Q120 206 148 232"
              fill="none"
              stroke={p.line}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <circle cx="94" cy="108" r="2.5" fill={p.accent} />
            <circle cx="148" cy="118" r="2" fill={p.accent} />
          </g>
        )}
      </svg>

      {/* Subtle atelier monogram watermark at base */}
      <div className="absolute bottom-4 inset-x-0 text-center">
        <span
          className={`font-editorial text-xs tracking-[0.22em] font-semibold ${
            isDark ? 'text-[#C69C53]' : 'text-[#8E6B28]'
          }`}
        >
          {initials}
        </span>
      </div>
    </div>
  );
}
