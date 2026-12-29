import { Link } from 'react-router-dom'
import { ArrowRight, Sparkles, ShieldCheck, Truck, RefreshCw } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { MEDIA } from '../config/media'
import ProductCard from '../components/ProductCard'

const MARQUEE_ITEMS = [
  'WOMEN · WESTERN & ETHNIC COUTURE',
  'KIDS ATELIER · AGES 1–12 YEARS',
  'COMPLIMENTARY SHIPPING ABOVE ₹2,999',
  'CHAMPAGNE EDIT · UP TO 25% OFF',
  'HAND-FINISHED NATURAL FABRICS',
]

export default function HomePage() {
  const { products, productsLoading, productsError, loadProducts } = useStore()

  const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 4)
  const womenBestSellers = products.filter((p) => p.collection === 'women').slice(0, 4)
  const kidsEdit = products.filter((p) => p.collection === 'kids')

  return (
    <div className="bg-[#FAF8F5]">
      {/* ============ 1. EDITORIAL SPLIT HERO BANNER ============ */}
      <section className="relative w-full min-h-[78vh] lg:min-h-[86vh] grid grid-cols-1 md:grid-cols-2 overflow-hidden bg-[#121211]">
        {/* Left Visual — Western Editorial */}
        <div className="relative min-h-[44vh] md:min-h-full overflow-hidden group">
          <img
            src={MEDIA.hero.westernCampaign}
            alt="Select Dresses Women Western Editorial"
            className="w-full h-full object-cover object-top animate-ken-burns"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121211]/75 via-[#121211]/15 to-[#121211]/25" />
          <Link
            to="/women?category=western"
            className="hidden md:flex absolute bottom-8 left-8 lg:left-10 items-center gap-3 text-[#FAF8F5] text-[10px] uppercase tracking-[0.28em] border-b border-[#D8C39E]/70 pb-1.5 hover:text-[#D8C39E] transition-colors"
          >
            Western Atelier <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Right Visual — Ethnic Editorial */}
        <div className="relative min-h-[44vh] md:min-h-full overflow-hidden group hidden md:block">
          <img
            src={MEDIA.hero.ethnicCampaign}
            alt="Select Dresses Women Ethnic Editorial"
            className="w-full h-full object-cover object-top animate-ken-burns"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121211]/75 via-[#121211]/15 to-[#121211]/25" />
          <Link
            to="/women?category=ethnic"
            className="absolute bottom-8 right-8 lg:right-10 flex items-center gap-3 text-[#FAF8F5] text-[10px] uppercase tracking-[0.28em] border-b border-[#D8C39E]/70 pb-1.5 hover:text-[#D8C39E] transition-colors"
          >
            Ethnic Couture <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Centered Editorial Headline Overlay */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <div className="pointer-events-auto max-w-2xl bg-[#121211]/28 md:bg-[#121211]/22 backdrop-blur-[2px] border border-[#FAF8F5]/20 px-7 py-10 sm:px-12 sm:py-12 animate-fade-up">
            <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.4em] text-[#E6D3AF] font-medium mb-4">
              Winter Atelier Collection · 2026
            </p>
            <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl font-light text-[#FAF8F5] leading-[1.02] tracking-tight">
              Quiet <span className="italic text-[#E8D7B7]">Luxury</span>,<br />
              Tailored for Every Moment
            </h1>
            <p className="text-xs sm:text-sm text-[#FAF8F5]/85 max-w-md mx-auto mt-5 leading-relaxed font-light">
              Discover curated Western silhouettes, hand-embroidered Ethnic wear, and heirloom
              pieces for children aged 1–12.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link
                to="/women"
                className="btn-luxury w-full sm:w-auto px-8 py-3.5 bg-[#FAF8F5] text-[#121211] text-[11px] uppercase tracking-[0.24em] font-medium hover:bg-[#D8C39E] transition-colors"
              >
                Shop Women
              </Link>
              <Link
                to="/kids"
                className="w-full sm:w-auto px-8 py-3.5 border border-[#FAF8F5]/80 text-[#FAF8F5] text-[11px] uppercase tracking-[0.24em] font-medium hover:bg-[#FAF8F5] hover:text-[#121211] transition-colors"
              >
                Explore Kids (1–12Y)
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ============ 2. MARQUEE RIBBON ============ */}
      <div className="bg-[#F3EFE9] border-y border-[#E4DDD2] py-3.5 overflow-hidden">
        <div className="animate-marquee flex items-center gap-12">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span
              key={idx}
              className="text-[10px] uppercase tracking-[0.28em] text-[#5B554C] whitespace-nowrap inline-flex items-center gap-3"
            >
              <span className="w-1 h-1 rounded-full bg-[#BFA065]" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {productsError ? (
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-5 text-center text-sm text-rose-700">
          {productsError}{' '}
          <button onClick={() => loadProducts().catch(() => {})} className="underline underline-offset-4">
            Try again
          </button>
        </div>
      ) : !productsLoading && products.length === 0 ? (
        <p className="max-w-[1440px] mx-auto px-6 lg:px-10 py-5 text-center text-sm text-[#756F66]">
          Our collection is being prepared. Please check back soon.
        </p>
      ) : null}

      {/* ============ 3. NEW ARRIVALS ============ */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-20 lg:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-[10px] uppercase tracking-[0.32em] text-[#9A7C45] font-medium">
              Just Landed
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl font-light text-[#121211] mt-2">
              New Arrivals
            </h2>
          </div>
          <Link
            to="/new-arrivals"
            className="nav-link-luxury inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[#121211] hover:text-[#9A7C45] w-fit"
          >
            View All New In <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* ============ 4. WOMEN: WESTERN VS ETHNIC DUAL EDITORIAL ============ */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 pb-20 lg:pb-24">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          <Link
            to="/women?category=western"
            className="group relative aspect-[4/5] sm:aspect-[3/4] overflow-hidden bg-[#EFEAE2]"
          >
            <img
              src={MEDIA.women.ivoryBlazer}
              alt="Women Western Collection"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover object-top transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121211]/70 via-[#121211]/10 to-transparent" />
            <div className="absolute bottom-8 left-8 right-8 text-[#FAF8F5]">
              <p className="text-[10px] uppercase tracking-[0.3em] text-[#E6D3AF] mb-2">
                Women's Wardrobe
              </p>
              <h3 className="font-serif text-4xl sm:text-5xl font-light">Western Edit</h3>
              <p className="text-xs text-[#FAF8F5]/80 mt-2 max-w-sm leading-relaxed">
                Sculpted slip dresses, tailored linen blazers, and minimalist day-to-night separates.
              </p>
              <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.26em] border-b border-[#FAF8F5]/70 pb-1 mt-5 group-hover:text-[#D8C39E] group-hover:border-[#D8C39E] transition-colors">
                Discover Western <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>

          <Link
            to="/women?category=ethnic"
            className="group relative aspect-[4/5] sm:aspect-[3/4] overflow-hidden bg-[#EFEAE2]"
          >
            <img
              src={MEDIA.women.ivoryAnarkali}
              alt="Women Ethnic Collection"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover object-top transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121211]/70 via-[#121211]/10 to-transparent" />
            <div className="absolute bottom-8 left-8 right-8 text-[#FAF8F5]">
              <p className="text-[10px] uppercase tracking-[0.3em] text-[#E6D3AF] mb-2">
                Heritage Craft
              </p>
              <h3 className="font-serif text-4xl sm:text-5xl font-light">Ethnic Couture</h3>
              <p className="text-xs text-[#FAF8F5]/80 mt-2 max-w-sm leading-relaxed">
                Ivory chikankari Anarkalis, tonal zari craftsmanship, and sheer scalloped organza.
              </p>
              <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.26em] border-b border-[#FAF8F5]/70 pb-1 mt-5 group-hover:text-[#D8C39E] group-hover:border-[#D8C39E] transition-colors">
                Discover Ethnic <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* ============ 5. KIDS CAMPAIGN (AGES 1–12) ============ */}
      <section className="bg-[#F3EFE9] border-y border-[#E4DDD2]">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-20 lg:py-24">
          <div className="relative overflow-hidden bg-[#E7DFD3] mb-14 grid grid-cols-1 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 aspect-[16/9] overflow-hidden">
              <img
                src={MEDIA.hero.kidsCampaign}
                alt="Select Dresses Kids Collection Ages 1 to 12"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div className="lg:col-span-5 p-8 sm:p-12 lg:p-14">
              <p className="text-[10px] uppercase tracking-[0.32em] text-[#9A7C45] font-medium">
                Ages 1–12 Years
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl font-light text-[#121211] mt-3 leading-[1.08]">
                Little <span className="italic">Atelier</span> Occasionwear
              </h2>
              <p className="text-sm text-[#4F4A43] leading-relaxed mt-4">
                Breathable European linens, whisper-soft cotton linings, and refined neutral tones
                tailored so little ones move freely through every celebration.
              </p>
              <Link
                to="/kids"
                className="btn-luxury inline-flex items-center gap-2.5 mt-7 px-8 py-3.5 bg-[#121211] text-[#FAF8F5] text-[11px] uppercase tracking-[0.22em]"
              >
                Shop Kids Edit <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
            {kidsEdit.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* ============ 6. SEASONAL OFFERS BANNER ============ */}
      <section className="relative bg-[#121211] text-[#FAF8F5] overflow-hidden">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.34em] text-[#D8C39E]">
              <Sparkles className="w-3.5 h-3.5" /> Private Seasonal Privilege
            </span>
            <h2 className="font-serif text-4xl sm:text-6xl font-light leading-[1.06]">
              Up to <span className="italic text-[#D8C39E]">25% Off</span> Signature Silhouettes
            </h2>
            <p className="text-sm text-[#FAF8F5]/70 max-w-lg leading-relaxed">
              Enjoy curated seasonal savings across evening slips, embroidered festive ensembles,
              and coordinated kids sets. Use code{' '}
              <span className="text-[#D8C39E] font-medium tracking-wider">SELECT10</span> for an
              additional 10% privilege at checkout.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/offers"
                className="btn-luxury px-8 py-3.5 bg-[#BFA065] text-[#121211] text-[11px] uppercase tracking-[0.24em] font-semibold hover:bg-[#D8C39E]"
              >
                Shop Seasonal Offers
              </Link>
              <Link
                to="/women"
                className="px-8 py-3.5 border border-[#FAF8F5]/40 text-[#FAF8F5] text-[11px] uppercase tracking-[0.24em] hover:border-[#D8C39E] hover:text-[#D8C39E] transition-colors"
              >
                Explore Full Catalog
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="border border-[#BFA065]/30 p-6 bg-[#FAF8F5]/[0.03]">
              <p className="font-serif text-3xl text-[#D8C39E]">SELECT10</p>
              <p className="text-[11px] text-[#FAF8F5]/65 mt-2">10% off orders above ₹2,000</p>
            </div>
            <div className="border border-[#BFA065]/30 p-6 bg-[#FAF8F5]/[0.03]">
              <p className="font-serif text-3xl text-[#D8C39E]">LUXE20</p>
              <p className="text-[11px] text-[#FAF8F5]/65 mt-2">20% off orders above ₹7,500</p>
            </div>
            <div className="col-span-2 border border-[#BFA065]/30 p-6 bg-[#FAF8F5]/[0.03] flex items-center justify-between">
              <div>
                <p className="font-serif text-2xl text-[#FAF8F5]">Complimentary Gift Wrapping</p>
                <p className="text-[11px] text-[#FAF8F5]/65 mt-1">
                  Ivory cotton keepsake bags on every atelier order
                </p>
              </div>
              <span className="font-serif text-xl italic text-[#D8C39E]">KIDS15</span>
            </div>
          </div>
        </div>
      </section>

      {/* ============ 7. CURATED WOMEN BEST SELLERS ============ */}
      <section className="max-w-[1440px] mx-auto px-6 lg:px-10 py-20 lg:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-[10px] uppercase tracking-[0.32em] text-[#9A7C45] font-medium">
              Most Coveted
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl font-light text-[#121211] mt-2">
              Women's Best Sellers
            </h2>
          </div>
          <Link
            to="/women"
            className="nav-link-luxury inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[#121211] hover:text-[#9A7C45] w-fit"
          >
            Shop All Women <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
          {womenBestSellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* ============ 8. ATELIER PROMISE STRIP ============ */}
      <section className="border-t border-[#E4DDD2] bg-[#F3EFE9]/70">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            { icon: Truck, title: 'Complimentary Shipping', desc: 'Insured express delivery above ₹2,999.' },
            { icon: RefreshCw, title: 'Effortless Returns', desc: 'Easy 7-day exchanges on unworn pieces.' },
            { icon: ShieldCheck, title: 'Quality Guaranteed', desc: 'Curated natural silks, linens & cottons.' },
            { icon: Sparkles, title: 'Atelier Packaging', desc: 'Signature ivory box & ribbon finish.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full border border-[#CFC6B7] flex items-center justify-center text-[#9A7C45] shrink-0">
                <Icon className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <div>
                <h4 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-[#121211]">
                  {title}
                </h4>
                <p className="text-xs text-[#756F66] mt-1 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
