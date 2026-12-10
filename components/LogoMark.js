// Sarlavha va pastki qismdagi logotip belgisi (SVG)
export default function LogoMark({ size = 40, id = 'lm' }) {
  const g = `url(#${id})`;
  return (
    <svg className="lmark" width={size} height={size} viewBox="0 0 940 940" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="940" y2="940" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3BE2A6" /><stop offset="1" stopColor="#0E9169" />
        </linearGradient>
      </defs>
      <rect width="940" height="940" rx="216" fill={g} />
      <circle cx="407" cy="540" r="183.5" fill="none" stroke="#fff" strokeWidth="65" />
      <path d="M560 686L709 828" stroke="#fff" strokeWidth="86" strokeLinecap="round" />
      <path d="M287 329L407 374L527 329V388Q407 460 287 388Z" fill="#fff" stroke={g} strokeWidth="36" strokeLinejoin="round" />
      <path d="M287 329L407 374L527 329V388Q407 460 287 388Z" fill="#fff" />
      <path d="M407 149L680 253L407 355L134 253Z" fill="#fff" />
      <path d="M682.5 250V395" stroke="#fff" strokeWidth="17" strokeLinecap="round" />
      <circle cx="682.5" cy="417" r="28.5" fill="#fff" />
    </svg>
  );
}
