import type { Mode } from './study'

export function Art({ mode }: { mode: Mode }) {
  return (
    <svg
      className="art"
      viewBox="0 0 94 80"
      fill="none"
      aria-hidden="true"
      strokeWidth="2.6"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {mode === 'cards' && (
        <g stroke="#255d58">
          <rect
            x="10"
            y="15"
            width="44"
            height="56"
            rx="7"
            fill="#6cbaa8"
            transform="rotate(-15 32 43)"
          />
          <rect x="22" y="9" width="45" height="57" rx="7" fill="#a3dccc" transform="rotate(-2 44 38)" />
          <g transform="rotate(13 56 39)">
            <rect x="34" y="10" width="45" height="59" rx="7" fill="#fffef0" />
            <path
              d="m56 20 3.8 7.1 8.3 1.6-6 6 .9 8-7-3.9-7 3.9 1-8-6-6 8.3-1.6Z"
              fill="#76c9b5"
              strokeWidth="2.1"
            />
            <path d="M45 51h23M49 58h15" strokeWidth="2.4" />
          </g>
        </g>
      )}
      {mode === 'quiz' && (
        <g stroke="#884327">
          <g transform="rotate(-12 40 40)">
            <rect x="13" y="12" width="48" height="60" rx="6" fill="#f9966b" />
            <rect x="18" y="8" width="48" height="60" rx="6" fill="#fff8e9" />
            <path d="m26 23 3 3 6-7m-9 19 3 3 6-7m-9 19 3 3 6-7" stroke="#cc5c33" />
            <path d="M41 24h15M41 39h11M41 54h6" strokeWidth="2.2" />
          </g>
          <g transform="rotate(32 65 43)">
            <path d="M58 16q7-5 14 0v44l-7 13-7-13Z" fill="#ff9959" />
            <path d="M58 24h14v6H58Z" fill="#ffe8b3" />
            <path d="M58 60h14l-7 13Z" fill="#ffebc4" />
            <path d="M65 34v20" stroke="#ffdf98" />
          </g>
        </g>
      )}
      {mode === 'review' && (
        <g stroke="#594a85">
          <g transform="rotate(9 47 40)">
            <rect x="19" y="10" width="52" height="63" rx="7" fill="#b7a7e6" />
            <path d="M27 57h44v11H26q-10-6 1-11Z" fill="#fffcf2" />
            <path d="M19 63V16q0-10 10-10h42v51H28q-7 0-9 6Z" fill="#c6b6ee" />
            <path d="M29 7v49M49 58h11v17l-5-4-6 4Z" fill="#937cc7" />
            <path d="M39 29a11 11 0 1 1 2 11m-2-19v9h9" strokeWidth="3.2" />
          </g>
        </g>
      )}
      {mode === 'exam' && (
        <g stroke="#795425" transform="rotate(-9 48 44)">
          <path d="M43 10h10v15H43Z" fill="#edb347" />
          <rect x="38" y="4" width="20" height="9" rx="3" fill="#f7bf59" />
          <path d="m67 25 8-9 5 5-8 9M22 30l-7-7 6-6 7 7" fill="#edb347" />
          <circle cx="47" cy="45" r="30.5" fill="#ffcd67" />
          <circle cx="47" cy="45" r="23" fill="#fff9e6" />
          <path d="M47 45V22A23 23 0 0 1 68 35Z" fill="#ffd779" stroke="none" />
          <path d="M47 26v4m19 15h-4M47 64v-4M28 45h4m15 0 12-11" />
          <circle cx="47" cy="45" r="3" fill="#94502c" />
        </g>
      )}
    </svg>
  )
}
