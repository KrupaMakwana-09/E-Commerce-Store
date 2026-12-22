import { X } from 'lucide-react'

const WOMEN_CHART = [
  ['XS', '32', '25', '35'],
  ['S', '34', '27', '37'],
  ['M', '36', '29', '39'],
  ['L', '38', '31', '41'],
  ['XL', '40', '34', '43'],
  ['XXL', '42', '36', '45'],
]

const KIDS_CHART = [
  ['1–2Y', '19–20', '19', '32–35'],
  ['3–4Y', '21–22', '20.5', '37–40'],
  ['5–6Y', '23–24', '22', '42–45'],
  ['7–8Y', '25–26', '23', '47–50'],
  ['9–10Y', '27–28', '24.5', '52–55'],
  ['11–12Y', '29–30', '26', '57–60'],
]

export default function SizeGuideModal({ isOpen, onClose, defaultTab = 'women' }) {
  if (!isOpen) return null
  const isKids = defaultTab === 'kids'

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[#121211]/50 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative w-full max-w-xl bg-[#FAF8F5] border border-[#E4DDD2] shadow-2xl p-6 sm:p-8 animate-fade-up">
        <div className="flex items-start justify-between mb-6">
          <div>
            <p className="text-[10px] uppercase tracking-[0.26em] text-[#9A7C45]">
              Atelier Fit Guide
            </p>
            <h3 className="font-serif text-3xl text-[#121211] mt-1">
              {isKids ? 'Kids Sizing (Ages 1–12)' : "Women's Sizing Chart"}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-[#121211] hover:text-[#9A7C45] cursor-pointer"
            aria-label="Close size guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-[#756F66] mb-5">
          All measurements are in inches. For an effortless relaxed drape or growth room in Kids
          wear, we recommend choosing one size up when between measurements.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-y border-[#121211] text-[10px] uppercase tracking-[0.2em] text-[#32302C]">
                {isKids ? (
                  <>
                    <th className="py-3 pr-4">Age Size</th>
                    <th className="py-3 pr-4">Chest</th>
                    <th className="py-3 pr-4">Waist</th>
                    <th className="py-3">Height</th>
                  </>
                ) : (
                  <>
                    <th className="py-3 pr-4">Size</th>
                    <th className="py-3 pr-4">Bust</th>
                    <th className="py-3 pr-4">Waist</th>
                    <th className="py-3">Hip</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DDD2]">
              {(isKids ? KIDS_CHART : WOMEN_CHART).map((row) => (
                <tr key={row[0]} className="hover:bg-[#F3EFE9]/60 transition-colors">
                  <td className="py-3 pr-4 font-medium text-[#121211]">{row[0]}</td>
                  <td className="py-3 pr-4 text-[#32302C]">{row[1]}"</td>
                  <td className="py-3 pr-4 text-[#32302C]">{row[2]}"</td>
                  <td className="py-3 text-[#32302C]">{row[3]}"</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
