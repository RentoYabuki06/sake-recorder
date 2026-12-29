const CUP = "M24.5 30.500h20l-2 11.500a3 3 0 0 1-3 2.500h-10a3 3 0 0 1-3-2.500z";

/** お銚子と、蛇の目のお猪口。scripts/icons.mjs がこの形からアプリアイコンを作る */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={className} fill="currentColor">
      <mask id="logo-gap">
        <rect width="48" height="48" fill="#fff" />
        <path d={CUP} fill="#000" stroke="#000" strokeWidth="4" />
        <ellipse cx="34.500" cy="30.500" rx="10" ry="3.600" fill="#000" stroke="#000" strokeWidth="4" />
      </mask>
      <path
        mask="url(#logo-gap)"
        d="M10 3.500h13a1.500 1.500 0 0 1 1.300 2.200L21.500 11v4.500c0 2.300 1.500 3.900 3.300 5.700A14 14 0 0 1 29 31.500c0 3.600-.4 6.600-1.200 9.700a4.300 4.300 0 0 1-4.200 3.300H9.400a4.300 4.300 0 0 1-4.200-3.300C4.400 38.100 4 35.100 4 31.500a14 14 0 0 1 4.200-10.300c1.800-1.800 3.300-3.400 3.300-5.700V11L8.700 5.700A1.500 1.500 0 0 1 10 3.500Z"
      />
      <path d={CUP} />
      <path
        fillRule="evenodd"
        d="M24.500 30.500a10 3.600 0 1 0 20 0a10 3.600 0 1 0-20 0ZM26.700 30.500a7.800 2.100 0 1 1 15.600 0a7.800 2.100 0 1 1-15.600 0Z"
      />
      <ellipse cx="34.500" cy="30.500" rx="7.800" ry="2.100" className="fill-surface" />
      <ellipse cx="34.500" cy="30.500" rx="3.400" ry="1" />
    </svg>
  );
}
