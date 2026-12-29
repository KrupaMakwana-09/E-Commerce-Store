import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { MEDIA } from '../config/media'

export default function AboutPage() {
  return (
    <div className="bg-[#FAF8F5] min-h-screen">
      <section className="relative min-h-[48vh] flex items-end overflow-hidden bg-[#121211]">
        <img
          src={MEDIA.hero.westernCampaign}
          alt="Select Dresses atelier collection"
          className="absolute inset-0 w-full h-full object-cover object-top opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#121211]/90 via-[#121211]/25 to-transparent" />
        <div className="relative max-w-[1440px] w-full mx-auto px-6 lg:px-10 py-16 text-[#FAF8F5]">
          <p className="text-[10px] uppercase tracking-[0.34em] text-[#D8C39E]">Our Atelier</p>
          <h1 className="font-serif text-5xl sm:text-7xl font-light mt-3">Dressed with intention</h1>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-6 py-16 sm:py-24 text-center">
        <p className="text-[10px] uppercase tracking-[0.32em] text-[#9A7C45]">Select Dresses</p>
        <h2 className="font-serif text-3xl sm:text-5xl font-light text-[#121211] mt-3">
          A considered wardrobe for every chapter
        </h2>
        <p className="text-sm sm:text-base text-[#5B554C] leading-relaxed mt-6">
          Select Dresses brings together contemporary Western silhouettes, expressive ethnic
          occasionwear, and thoughtful pieces for children. Our collections are curated to make
          getting dressed feel personal, comfortable, and quietly confident.
        </p>
        <p className="text-sm sm:text-base text-[#5B554C] leading-relaxed mt-4">
          From everyday edits to special celebrations, we believe the pieces you reach for should
          feel as considered as the moments you wear them for.
        </p>
        <Link
          to="/women"
          className="inline-flex items-center gap-2 mt-8 px-8 py-3.5 bg-[#121211] text-[#FAF8F5] text-[10px] uppercase tracking-[0.22em]"
        >
          Explore the collection <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </section>
    </div>
  )
}
