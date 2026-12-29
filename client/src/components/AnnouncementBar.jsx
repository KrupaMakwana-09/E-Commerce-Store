import { Link } from 'react-router-dom'
import { IS_DEMO_MODE } from '../services/api'

export default function AnnouncementBar() {
  return (
    <div className="bg-[#121211] text-[#FAF8F5] border-b border-[#BFA065]/20 text-[10px] sm:text-[11px] tracking-[0.2em] uppercase overflow-hidden">
      <div className="max-w-[1440px] mx-auto px-4 h-9 flex items-center justify-between gap-4">
        <span className="hidden md:inline-flex items-center gap-2 text-[#D8C39E]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#BFA065]" />
          Complimentary shipping above ₹2,999
        </span>
        <div className="flex-1 md:flex-none text-center truncate">
          <Link to="/offers" className="hover:text-[#D8C39E] transition-colors">
            Winter Atelier Edit — Up to 25% Off · Code <span className="text-[#D8C39E] font-semibold">SELECT10</span>
          </Link>
        </div>
        {IS_DEMO_MODE && (
          <span className="hidden lg:inline-flex items-center gap-1.5 text-[#FAF8F5]/70">
            Frontend Preview · Demo Mode
          </span>
        )}
      </div>
    </div>
  )
}
