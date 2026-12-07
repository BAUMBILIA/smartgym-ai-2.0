import type { ExerciseId } from '../types/posture';

interface Props {
  exerciseId: ExerciseId;
  className?: string;
}

export function ExercisePoseDiagram({ exerciseId, className = '' }: Props) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-slate-900 border border-slate-800/80 ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 320 180"
        className="w-full h-full block"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Subtle technical grid */}
        <path
          d="M0 45H320M0 90H320M0 135H320M80 0V180M160 0V180M240 0V180"
          stroke="rgba(148,163,184,0.1)"
          strokeWidth="1"
        />
        <line
          x1="24"
          y1="152"
          x2="296"
          y2="152"
          stroke="rgba(148,163,184,0.28)"
          strokeWidth="1.5"
        />

        {exerciseId === 'pushups' && (
          <g>
            {/* Reference horizontal body line */}
            <line
              x1="76"
              y1="96"
              x2="248"
              y2="146"
              stroke="rgba(16,185,129,0.25)"
              strokeDasharray="4 4"
              strokeWidth="1.5"
            />
            {/* Skeleton */}
            <path
              d="M78 96 L96 122 L84 148 M78 96 L160 120 L212 135 L252 148"
              stroke="#10B981"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="58" cy="86" r="10" stroke="#10B981" strokeWidth="3" fill="#0F172A" />
            {[
              [78, 96],
              [96, 122],
              [84, 148],
              [160, 120],
              [212, 135],
              [252, 148],
            ].map(([cx, cy], i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r="4.5"
                fill="#FFFFFF"
                stroke="#059669"
                strokeWidth="2"
              />
            ))}
            {/* Angle arc at elbow */}
            <path
              d="M86 112 A 14 14 0 0 1 92 134"
              stroke="#34D399"
              strokeWidth="2"
            />
            <text
              x="108"
              y="126"
              fill="#6EE7B7"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
            >
              90°
            </text>
            <text
              x="154"
              y="108"
              fill="#94A3B8"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              180°
            </text>
          </g>
        )}

        {exerciseId === 'squats' && (
          <g>
            {/* Depth target line */}
            <line
              x1="96"
              y1="108"
              x2="226"
              y2="108"
              stroke="rgba(16,185,129,0.28)"
              strokeDasharray="4 4"
              strokeWidth="1.5"
            />
            <path
              d="M150 54 L178 106 L132 108 L156 148 M150 54 L120 68 L104 60"
              stroke="#10B981"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="152" cy="36" r="10" stroke="#10B981" strokeWidth="3" fill="#0F172A" />
            {[
              [150, 54],
              [178, 106],
              [132, 108],
              [156, 148],
              [120, 68],
              [104, 60],
            ].map(([cx, cy], i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r="4.5"
                fill="#FFFFFF"
                stroke="#059669"
                strokeWidth="2"
              />
            ))}
            <text
              x="98"
              y="112"
              fill="#6EE7B7"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
            >
              88°
            </text>
          </g>
        )}

        {exerciseId === 'plank' && (
          <g>
            <path
              d="M84 102 L82 146 L60 148 M84 102 L166 122 L214 134 L258 146"
              stroke="#10B981"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="62" cy="92" r="10" stroke="#10B981" strokeWidth="3" fill="#0F172A" />
            {[
              [84, 102],
              [82, 146],
              [60, 148],
              [166, 122],
              [214, 134],
              [258, 146],
            ].map(([cx, cy], i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r="4.5"
                fill="#FFFFFF"
                stroke="#059669"
                strokeWidth="2"
              />
            ))}
            <text
              x="152"
              y="108"
              fill="#6EE7B7"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
            >
              178°
            </text>
          </g>
        )}

        {exerciseId === 'lunges' && (
          <g>
            <path
              d="M158 46 L158 96 L112 106 L110 148 M158 96 L192 126 L224 146 M158 56 L146 86"
              stroke="#10B981"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="158" cy="30" r="10" stroke="#10B981" strokeWidth="3" fill="#0F172A" />
            {[
              [158, 56],
              [158, 96],
              [112, 106],
              [110, 148],
              [192, 126],
              [224, 146],
            ].map(([cx, cy], i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r="4.5"
                fill="#FFFFFF"
                stroke="#059669"
                strokeWidth="2"
              />
            ))}
            <text
              x="76"
              y="108"
              fill="#6EE7B7"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
            >
              92°
            </text>
          </g>
        )}

        {exerciseId === 'shoulder_press' && (
          <g>
            <path
              d="M140 62 L180 62 M140 62 L126 42 L130 22 M180 62 L194 42 L190 22 M140 62 L144 108 L180 108 L180 62 M144 108 L144 148 M176 108 L176 148"
              stroke="#10B981"
              strokeWidth="3.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="160" cy="40" r="10" stroke="#10B981" strokeWidth="3" fill="#0F172A" />
            {[
              [140, 62],
              [180, 62],
              [126, 42],
              [194, 42],
              [130, 22],
              [190, 22],
            ].map(([cx, cy], i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r="4.5"
                fill="#FFFFFF"
                stroke="#059669"
                strokeWidth="2"
              />
            ))}
            <text
              x="204"
              y="40"
              fill="#6EE7B7"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
            >
              168°
            </text>
          </g>
        )}

        {exerciseId === 'glute_bridge' && (
          <g>
            <path
              d="M78 134 L148 98 L206 96 L220 148 M78 134 L126 146"
              stroke="#10B981"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="56" cy="134" r="10" stroke="#10B981" strokeWidth="3" fill="#0F172A" />
            {[
              [78, 134],
              [148, 98],
              [206, 96],
              [220, 148],
              [126, 146],
            ].map(([cx, cy], i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r="4.5"
                fill="#FFFFFF"
                stroke="#059669"
                strokeWidth="2"
              />
            ))}
            <text
              x="136"
              y="84"
              fill="#6EE7B7"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
            >
              174°
            </text>
          </g>
        )}

        {exerciseId === 'wall_sit' && (
          <g>
            {/* Wall reference */}
            <line x1="106" y1="22" x2="106" y2="152" stroke="#64748B" strokeWidth="3" />
            <path
              d="M114 54 L114 106 L186 106 L186 148 M114 64 L138 90"
              stroke="#10B981"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="116" cy="36" r="10" stroke="#10B981" strokeWidth="3" fill="#0F172A" />
            {[
              [114, 54],
              [114, 106],
              [186, 106],
              [186, 148],
              [138, 90],
            ].map(([cx, cy], i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r="4.5"
                fill="#FFFFFF"
                stroke="#059669"
                strokeWidth="2"
              />
            ))}
            <text
              x="194"
              y="104"
              fill="#6EE7B7"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
            >
              90°
            </text>
          </g>
        )}

        {exerciseId === 'warrior_two' && (
          <g>
            <path
              d="M68 62 L252 62 M144 62 L144 106 L176 106 L176 62 M144 106 L104 120 L102 150 M176 106 L220 148"
              stroke="#10B981"
              strokeWidth="3.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="160" cy="40" r="10" stroke="#10B981" strokeWidth="3" fill="#0F172A" />
            {[
              [68, 62],
              [144, 62],
              [176, 62],
              [252, 62],
              [104, 120],
              [102, 150],
              [220, 148],
            ].map(([cx, cy], i) => (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r="4.5"
                fill="#FFFFFF"
                stroke="#059669"
                strokeWidth="2"
              />
            ))}
            <text
              x="68"
              y="124"
              fill="#6EE7B7"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
            >
              98°
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
