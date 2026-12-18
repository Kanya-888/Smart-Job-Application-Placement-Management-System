const PALETTES = [
  'bg-emerald-500 text-white',
  'bg-orange-500 text-white',
  'bg-sky-500 text-white',
  'bg-violet-600 text-white',
  'bg-rose-500 text-white',
  'bg-indigo-600 text-white',
  'bg-teal-500 text-white',
];

export default function CompanyBadge({ company = 'C', size = 'md' }) {
  const name = company.trim() || 'C';
  const charCode = name.charCodeAt(0) + (name.charCodeAt(1) || 0);
  const palette = PALETTES[charCode % PALETTES.length];
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  const sizes = {
    sm: 'w-8 h-8 text-xs rounded-xl',
    md: 'w-10 h-10 text-sm rounded-xl',
    lg: 'w-11 h-11 text-base rounded-2xl',
  };

  return (
    <div
      className={`${sizes[size] || sizes.md} ${palette} font-bold flex items-center justify-center shrink-0 shadow-xs`}
    >
      {initials}
    </div>
  );
}
