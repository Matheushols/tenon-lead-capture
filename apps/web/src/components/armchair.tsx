/** One chair, in two moments of its life. */
export function Armchair({ worn = false }: { worn?: boolean }) {
  const wood = worn ? "#8d7f78" : "#b9632a";
  const shade = worn ? "#6f635e" : "#8f4719";
  const cloth = worn ? "#a59aa9" : "#5b2375";
  const fold = worn ? "#8c8191" : "#47175d";
  const light = worn ? "#b5abb8" : "#743592";

  return (
    <svg viewBox="0 0 600 560" className="h-full w-full" aria-hidden="true">
      <ellipse cx="300" cy="524" rx="225" ry="15" fill="#25122f" opacity="0.16" />

      {/* Back legs */}
      <path d="M196 392h22l-10 116h-14zM404 392h-22l10 116h14z" fill={shade} />

      {/* Back */}
      <rect x="156" y="62" width="288" height="284" rx="54" fill={shade} />
      <rect x="170" y="76" width="260" height="262" rx="44" fill={cloth} />
      <path
        d="M196 98c60-16 148-16 208 0"
        stroke={light}
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M257 90v240M343 90v240" stroke={fold} strokeWidth="4" fill="none" />
      {[150, 226].map((y) =>
        [214, 300, 386].map((x) =>
          worn && x === 300 && y === 150 ? null : (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="8" fill={fold} />
          ),
        ),
      )}

      {/* Seat */}
      <rect x="128" y="300" width="344" height="74" rx="32" fill={cloth} />
      <path
        d="M154 316c90-10 202-10 292 0"
        stroke={light}
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M132 350c100 14 236 14 336 0" stroke={fold} strokeWidth="4" fill="none" />

      {/* Rail, arms and front legs */}
      <rect x="112" y="370" width="376" height="26" rx="6" fill={wood} />
      <path d="M96 246h30v140h-30zM474 246h30v140h-30z" fill={wood} />
      <rect x="74" y="228" width="80" height="28" rx="14" fill={wood} />
      <rect x="446" y="228" width="80" height="28" rx="14" fill={wood} />
      <path
        d="M86 236h50M458 236h50"
        stroke={worn ? "#a4968f" : "#d98a4e"}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M470 396h32l10 124h-18z" fill={wood} />

      {worn ? (
        <>
          <path d="M130 396H98l-4 46 12-8 8 14 9-10z" fill={wood} />
          <path d="M40 506l78-22 6 9-7 8 5 7-76 14z" fill={wood} />
          {/* Torn seat, with the filling coming out */}
          <path
            d="M318 322l20-12 26 10 30-8 18 14-16 16 8 12-34-4-20 10-14-14-22-2z"
            fill="#e9dfcf"
          />
          <path
            d="M330 326c14-8 22 8 36-2s20 4 32-2M336 340c18-6 30 8 50-2"
            stroke="#c3b49d"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M212 262l34 22-10 10 24 20"
            stroke="#6b606f"
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
          />
          <ellipse cx="376" cy="184" rx="34" ry="26" fill="#7d7282" opacity="0.45" />
          <path
            d="M480 262l14 28-10 18 12 30M100 284l18 22-8 26M150 378l60 8M330 386l80-7"
            stroke="#4d4340"
            strokeWidth="3"
            fill="none"
          />
        </>
      ) : (
        <>
          <path d="M130 396H98L88 520h18z" fill={wood} />
          <path
            d="M108 262c6 34-6 66 2 108M486 262c-6 34 6 66-2 108M140 382c90 6 220-6 320 1"
            stroke={shade}
            strokeWidth="2.5"
            fill="none"
            opacity="0.7"
          />
        </>
      )}
    </svg>
  );
}
