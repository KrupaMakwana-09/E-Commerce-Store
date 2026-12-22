import { Link } from 'react-router-dom'

export default function BrandLogo({ variant = 'dark', size = 'md', asLink = true }) {
  const isLight = variant === 'light'
  const textColor = isLight ? 'text-[#FAF8F5]' : 'text-[#121211]'
  const subColor = isLight ? 'text-[#D8C39E]' : 'text-[#9A7C45]'
  const sizing =
    size === 'lg'
      ? 'text-2xl sm:text-3xl tracking-[0.22em]'
      : size === 'sm'
      ? 'text-sm tracking-[0.2em]'
      : 'text-lg sm:text-xl tracking-[0.22em]'

  const inner = (
    <span className="inline-flex flex-col items-start leading-none select-none group">
      <span className={`font-serif font-medium uppercase ${sizing} ${textColor} transition-colors`}>
        Select <span className="font-light italic tracking-[0.14em] lowercase">dresses</span>
      </span>
      <span className={`text-[9px] uppercase tracking-[0.38em] mt-1 ${subColor} font-sans font-medium`}>
        Atelier · Est. 2020
      </span>
    </span>
  )

  if (!asLink) return inner
  return (
    <Link to="/" aria-label="Select Dresses Home" className="inline-flex items-center">
      {inner}
    </Link>
  )
}
