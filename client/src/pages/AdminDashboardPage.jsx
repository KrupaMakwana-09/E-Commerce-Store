import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Users,
  Tag,
  Plus,
  Trash2,
  Edit3,
  ArrowLeft,
  X,
  TrendingUp,
  IndianRupee,
  Info,
  Menu,
  Upload,
  AlertTriangle,
} from 'lucide-react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { api, IS_DEMO_MODE } from '../services/api'
import { formatPrice } from '../data/products'
import { REVENUE_CHART_DATA, CATEGORY_SPLIT_DATA } from '../data/seedData'
import { MEDIA } from '../config/media'
import BrandLogo from '../components/BrandLogo'
import NotificationBell from '../components/NotificationBell'

const NAV_TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'inventory', label: 'Inventory', icon: AlertTriangle },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'offers', label: 'Offers & Coupons', icon: Tag },
]

const STATUS_STYLES = {
  Pending: 'bg-stone-100 text-stone-700 border-stone-300',
  Confirmed: 'bg-[#F4EDE0] text-[#9A7C45] border-[#D8C39E]',
  Processing: 'bg-amber-50 text-amber-800 border-amber-200',
  Shipped: 'bg-stone-100 text-stone-800 border-stone-300',
  'Out for Delivery': 'bg-blue-50 text-blue-800 border-blue-200',
  Delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Cancelled: 'bg-rose-50 text-rose-800 border-rose-200',
}

const PIE_COLORS = ['#121211', '#BFA065', '#D6C8B6']

export default function AdminDashboardPage() {
  const {
    products,
    productsLoading,
    productsError,
    orders,
    customers,
    coupons,
    couponsError,
    addProduct,
    updateProduct,
    deleteProduct,
    updateOrderStatus,
    toggleCoupon,
    addCoupon,
  } = useStore()
  const { showToast } = useToast()

  const [tab, setTab] = useState('overview')
  const [salesPeriod, setSalesPeriod] = useState('monthly')
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' })
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [analyticsError, setAnalyticsError] = useState('')
  const [overviewData, setOverviewData] = useState(null)
  const [salesSeries, setSalesSeries] = useState([])
  const [orderAnalytics, setOrderAnalytics] = useState(null)
  const [productAnalytics, setProductAnalytics] = useState(null)
  const [customerAnalytics, setCustomerAnalytics] = useState(null)
  const [inventoryAnalytics, setInventoryAnalytics] = useState(null)
  const [orderSearch, setOrderSearch] = useState('')
  const [orderStatusFilter, setOrderStatusFilter] = useState('')
  const [liveOrders, setLiveOrders] = useState(null)
  const [liveOrdersError, setLiveOrdersError] = useState('')
  const [liveCustomers, setLiveCustomers] = useState([])
  const [liveCustomersError, setLiveCustomersError] = useState('')

  useEffect(() => {
    if (IS_DEMO_MODE) return
    let cancelled = false
    setAnalyticsLoading(true)
    setAnalyticsError('')

    const params = {
      ...(dateRange.startDate ? { startDate: dateRange.startDate } : {}),
      ...(dateRange.endDate ? { endDate: dateRange.endDate } : {}),
    }

    Promise.all([
      api.adminAnalytics.overview(params),
      api.adminAnalytics.sales({ ...params, period: salesPeriod }),
      api.adminAnalytics.orders(params),
      api.adminAnalytics.products(params),
      api.adminAnalytics.customers(params),
      api.adminAnalytics.inventory(),
    ])
      .then(([ov, sa, or, pr, cu, inv]) => {
        if (cancelled) return
        setOverviewData(ov.overview)
        setSalesSeries(sa.series || [])
        setOrderAnalytics(or)
        setProductAnalytics(pr)
        setCustomerAnalytics(cu)
        setInventoryAnalytics(inv)
      })
      .catch((err) => {
        if (!cancelled) setAnalyticsError(err.message || 'Could not load live analytics.')
      })
      .finally(() => {
        if (!cancelled) setAnalyticsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [salesPeriod, dateRange.startDate, dateRange.endDate])

  useEffect(() => {
    if (IS_DEMO_MODE || tab !== 'orders') return
    let cancelled = false
    setLiveOrdersError('')
    api.orders
      .getAdminAll({ search: orderSearch, status: orderStatusFilter })
      .then((res) => {
        if (!cancelled) setLiveOrders(res.orders || [])
      })
      .catch((error) => {
        if (!cancelled) setLiveOrdersError(error.message || 'Could not load orders.')
      })
    return () => {
      cancelled = true
    }
  }, [tab, orderSearch, orderStatusFilter])

  useEffect(() => {
    if (IS_DEMO_MODE || tab !== 'customers') return
    let cancelled = false
    setLiveCustomersError('')
    api.auth
      .getUsers()
      .then((response) => {
        if (cancelled) return
        setLiveCustomers((response.users || [])
          .filter((user) => user.role === 'user')
          .map((user) => {
            return {
              id: String(user._id || user.id),
              fullName: user.fullName,
              email: user.email,
              phone: user.phone,
              ordersCount: user.ordersCount || 0,
              totalSpent: user.totalSpent || 0,
              joinedAt: user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—',
            }
          }))
      })
      .catch((error) => {
        if (!cancelled) setLiveCustomersError(error.message || 'Could not load customers.')
      })
    return () => {
      cancelled = true
    }
  }, [tab])

  const displayedOrders = useMemo(() => {
    if (!IS_DEMO_MODE) return liveOrders || []
    return orders.filter((o) => {
      const idMatch =
        !orderSearch ||
        String(o.orderNumber || o.id).toLowerCase().includes(orderSearch.toLowerCase())
      const stMatch = !orderStatusFilter || o.status === orderStatusFilter
      return idMatch && stMatch
    })
  }, [orders, liveOrders, orderSearch, orderStatusFilter])
  const displayedCustomers = IS_DEMO_MODE ? customers : liveCustomers
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [productModalOpen, setProductModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [form, setForm] = useState({
    name: '',
    sku: '',
    collection: 'women',
    category: 'western',
    subCategory: 'Dresses',
    price: 4990,
    originalPrice: 6490,
    stock: 15,
    badge: 'New Arrival',
    image: MEDIA.women.champagneSlip,
    gallery: [],
    imageAssets: [],
    description: '',
  })
  const [selectedFiles, setSelectedFiles] = useState([])
  const [filePreviews, setFilePreviews] = useState([])
  const [uploadingImages, setUploadingImages] = useState(false)
  const [couponForm, setCouponForm] = useState({
    code: '',
    discountPercent: 10,
    minOrder: 2500,
    description: '',
  })

  const stats = useMemo(() => {
    const orderRevenue = orders.reduce((s, o) => s + (Number(o.total) || 0), 0)
    const lowStock = products.filter((p) => p.stock <= 12).length
    return {
      orderRevenue,
      totalOrders: orders.length,
      totalProducts: products.length,
      totalCustomers: customers.length,
      lowStock,
    }
  }, [orders, products, customers])

  const openCreateModal = () => {
    setEditingProduct(null)
    setSelectedFiles([])
    setFilePreviews([])
    setForm({
      name: '',
      sku: '',
      collection: 'women',
      category: 'western',
      subCategory: 'Dresses',
      price: 4990,
      originalPrice: 6490,
      stock: 15,
      badge: 'New Arrival',
      image: MEDIA.women.champagneSlip,
      gallery: [],
      imageAssets: [],
      description: 'Refined luxury piece crafted from breathable natural fabric.',
    })
    setProductModalOpen(true)
  }

  const openEditModal = (product) => {
    setEditingProduct(product)
    setSelectedFiles([])
    setFilePreviews([])
    setForm({
      name: product.name,
      sku: product.sku || '',
      collection: product.collection,
      category: product.category,
      subCategory: product.subCategory,
      price: product.price,
      originalPrice: product.originalPrice || product.price,
      stock: product.stock,
      badge: product.badge || '',
      image: product.image,
      gallery: product.gallery || product.images || [product.image].filter(Boolean),
      imageAssets: product.imageAssets || [],
      description: product.description,
    })
    setProductModalOpen(true)
  }

  const handleSelectImageFiles = (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return
    setSelectedFiles((prev) => [...prev, ...files].slice(0, 6))
    const previews = files.map((f) => ({ name: f.name, url: URL.createObjectURL(f) }))
    setFilePreviews((prev) => [...prev, ...previews].slice(0, 6))
  }

  const handleUploadSelectedImages = async () => {
    if (selectedFiles.length === 0) return
    setUploadingImages(true)
    try {
      if (IS_DEMO_MODE) {
        const urls = filePreviews.map((p) => p.url)
        setForm((prev) => ({
          ...prev,
          image: prev.image || urls[0],
          gallery: [...(prev.gallery || []), ...urls],
        }))
        setSelectedFiles([])
        setFilePreviews([])
        showToast(`${urls.length} preview image(s) attached (Demo Mode).`)
      } else {
        const res = await api.uploads.uploadProductImages(
          selectedFiles,
          editingProduct?._id || ''
        )
        const uploaded = res.images || []
        const urls = uploaded.map((u) => u.url)
        setForm((prev) => ({
          ...prev,
          image: prev.image && prev.image !== MEDIA.women.champagneSlip ? prev.image : urls[0] || prev.image,
          gallery: [...(prev.gallery || []), ...urls],
          imageAssets: [...(prev.imageAssets || []), ...uploaded],
        }))
        setSelectedFiles([])
        setFilePreviews([])
        showToast(res.message || `${uploaded.length} image(s) uploaded to Cloudinary.`)
      }
    } catch (err) {
      showToast(err.message || 'Image upload failed.', 'error')
    } finally {
      setUploadingImages(false)
    }
  }

  const handleRemoveUploadedImage = async (url, publicId) => {
    if (!IS_DEMO_MODE && publicId) {
      try {
        await api.uploads.deleteProductImage(publicId, editingProduct?._id || '')
        showToast('Image deleted from Cloudinary.', 'info')
      } catch (err) {
        showToast(err.message || 'Could not delete image.', 'error')
        return
      }
    }
    setForm((prev) => {
      const nextGallery = (prev.gallery || []).filter((u) => u !== url)
      const nextAssets = (prev.imageAssets || []).filter((a) => a.url !== url)
      return {
        ...prev,
        gallery: nextGallery,
        imageAssets: nextAssets,
        image: prev.image === url ? nextGallery[0] || '' : prev.image,
      }
    })
  }

  const handleSaveProduct = async (e) => {
    e.preventDefault()
    const payload = {
      ...form,
      price: Number(form.price),
      originalPrice: form.originalPrice === '' ? undefined : Number(form.originalPrice),
      stock: Number(form.stock),
      images: form.gallery?.length ? form.gallery : [form.image].filter(Boolean),
      isNewArrival: true,
      isOffer: Number(form.originalPrice) > Number(form.price),
    }
    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, payload)
        showToast(`Updated "${payload.name}".`)
      } else {
        await addProduct(payload)
        showToast(`Added "${payload.name}" to catalog.`)
      }
      setProductModalOpen(false)
    } catch (error) {
      showToast(error.message || 'Could not save product.', 'error')
    }
  }

  const handleAddCoupon = async (e) => {
    e.preventDefault()
    if (!couponForm.code.trim()) return
    try {
      await addCoupon({
        ...couponForm,
        discountPercent: Number(couponForm.discountPercent),
        minOrder: Number(couponForm.minOrder),
      })
      setCouponForm({ code: '', discountPercent: 10, minOrder: 2500, description: '' })
      showToast(`Coupon ${couponForm.code.toUpperCase()} added.`)
    } catch (error) {
      showToast(error.message || 'Could not create coupon.', 'error')
    }
  }

  const handleToggleCoupon = async (coupon) => {
    try {
      await toggleCoupon(coupon.code)
    } catch (error) {
      showToast(error.message || 'Could not update coupon.', 'error')
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F4EF] text-[#121211] flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#121211] text-[#FAF8F5] flex flex-col justify-between p-6 transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between pb-6 border-b border-[#FAF8F5]/12">
            <BrandLogo variant="light" size="sm" asLink={true} />
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-[#FAF8F5]/70 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <p className="text-[9px] uppercase tracking-[0.28em] text-[#D8C39E] mt-6 mb-3 px-2">
            Atelier Console
          </p>
          <nav className="space-y-1">
            {NAV_TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => {
                  setTab(id)
                  setSidebarOpen(false)
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                  tab === id
                    ? 'bg-[#BFA065] text-[#121211] font-semibold'
                    : 'text-[#FAF8F5]/72 hover:bg-[#FAF8F5]/10 hover:text-[#FAF8F5]'
                }`}
              >
                <Icon className="w-4 h-4" strokeWidth={1.6} />
                {label}
              </button>
            ))}
          </nav>
        </div>

        <div className="pt-6 border-t border-[#FAF8F5]/12 space-y-3">
          <div className="px-3 py-2.5 bg-[#FAF8F5]/[0.05] border border-[#BFA065]/30 text-[10px] text-[#FAF8F5]/70 leading-relaxed">
            <strong className="text-[#D8C39E] block mb-0.5 uppercase tracking-[0.14em]">
              Demo Preview Mode
            </strong>
            Changes save to browser localStorage until MongoDB is linked.
          </div>
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-2 text-[11px] uppercase tracking-[0.18em] text-[#FAF8F5]/75 hover:text-[#D8C39E]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Storefront
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="bg-[#FAF8F5] border-b border-[#E4DDD2] px-6 py-4 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#121211] cursor-pointer"
              aria-label="Open admin sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <p className="text-[10px] uppercase tracking-[0.26em] text-[#9A7C45]">
                Select Dresses · Admin
              </p>
              <h1 className="font-serif text-2xl sm:text-3xl text-[#121211] leading-none mt-0.5">
                {NAV_TABS.find((t) => t.id === tab)?.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell scope="admin" />
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] px-3 py-1.5 bg-[#F4EDE0] border border-[#D8C39E] text-[#9A7C45]">
              <Info className="w-3 h-3" /> Local Storage Demo
            </span>
            <button
              onClick={openCreateModal}
              className="px-4 py-2.5 bg-[#121211] text-[#FAF8F5] text-[10px] uppercase tracking-[0.2em] inline-flex items-center gap-1.5 hover:bg-[#32302C] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Product
            </button>
          </div>
        </header>

        <main className="p-6 lg:p-8 space-y-8 max-w-[1400px] w-full mx-auto">
          {/* ============ OVERVIEW ============ */}
          {tab === 'overview' && (
            <>
              {!IS_DEMO_MODE && analyticsError && (
                <div className="p-4 bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {analyticsError}
                </div>
              )}

              {!IS_DEMO_MODE && (
                <div className="bg-[#FAF8F5] border border-[#E4DDD2] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] uppercase tracking-[0.2em] text-[#756F66]">Date Range</span>
                    <input
                      type="date"
                      value={dateRange.startDate}
                      onChange={(e) => setDateRange((p) => ({ ...p, startDate: e.target.value }))}
                      className="px-2.5 py-1.5 border border-[#CFC6B7] bg-transparent text-xs"
                    />
                    <span className="text-[#756F66]">to</span>
                    <input
                      type="date"
                      value={dateRange.endDate}
                      onChange={(e) => setDateRange((p) => ({ ...p, endDate: e.target.value }))}
                      className="px-2.5 py-1.5 border border-[#CFC6B7] bg-transparent text-xs"
                    />
                    {(dateRange.startDate || dateRange.endDate) && (
                      <button
                        type="button"
                        onClick={() => setDateRange({ startDate: '', endDate: '' })}
                        className="text-[10px] uppercase tracking-[0.16em] text-[#9A7C45] underline cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {['daily', 'weekly', 'monthly', 'yearly'].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setSalesPeriod(p)}
                        className={`px-3 py-1 text-[10px] uppercase tracking-[0.16em] border cursor-pointer ${
                          salesPeriod === p
                            ? 'bg-[#121211] text-[#D8C39E] border-[#121211]'
                            : 'border-[#CFC6B7] text-[#5B554C]'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                {(!IS_DEMO_MODE && analyticsLoading && !overviewData
                  ? Array.from({ length: 4 }).map((_, idx) => (
                      <div key={idx} className="bg-[#FAF8F5] border border-[#E4DDD2] p-6 h-32 animate-pulse" />
                    ))
                  : [
                      {
                        label: IS_DEMO_MODE ? 'Sample Orders Value' : 'Total Revenue (Paid)',
                        value: formatPrice(IS_DEMO_MODE ? stats.orderRevenue : overviewData?.totalRevenue || 0),
                        sub: IS_DEMO_MODE
                          ? 'Demo mode sample'
                          : overviewData?.revenueGrowthPercent !== null &&
                            overviewData?.revenueGrowthPercent !== undefined
                          ? `${overviewData.revenueGrowthPercent >= 0 ? '+' : ''}${overviewData.revenueGrowthPercent}% vs prior 30d`
                          : `${overviewData?.paidOrders || 0} paid order(s)`,
                        icon: IndianRupee,
                      },
                      {
                        label: 'Total Orders',
                        value: IS_DEMO_MODE ? stats.totalOrders : overviewData?.totalOrders || 0,
                        sub: IS_DEMO_MODE
                          ? 'Includes demo checkouts'
                          : `Pending ${overviewData?.pendingOrders || 0} · Delivered ${overviewData?.deliveredOrders || 0} · Cancelled ${overviewData?.cancelledOrders || 0}`,
                        icon: ShoppingBag,
                      },
                      {
                        label: 'Active Products',
                        value: IS_DEMO_MODE ? stats.totalProducts : overviewData?.totalProducts || 0,
                        sub: IS_DEMO_MODE
                          ? `${stats.lowStock} low stock alerts`
                          : `${overviewData?.lowStockProducts || 0} low stock · ${overviewData?.outOfStockProducts || 0} out of stock`,
                        icon: Package,
                      },
                      {
                        label: 'Registered Customers',
                        value: IS_DEMO_MODE ? stats.totalCustomers : overviewData?.totalCustomers || 0,
                        sub: IS_DEMO_MODE
                          ? 'Demo customer list'
                          : `${customerAnalytics?.returningCustomers || 0} returning · ${customerAnalytics?.newCustomers || 0} new`,
                        icon: Users,
                      },
                    ].map(({ label, value, sub, icon: Icon }) => (
                      <div key={label} className="bg-[#FAF8F5] border border-[#E4DDD2] p-6">
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-[10px] uppercase tracking-[0.22em] text-[#756F66]">
                            {label}
                          </span>
                          <div className="w-8 h-8 rounded-full bg-[#F4EDE0] text-[#9A7C45] flex items-center justify-center">
                            <Icon className="w-4 h-4" strokeWidth={1.6} />
                          </div>
                        </div>
                        <p className="font-serif text-3xl sm:text-4xl text-[#121211]">{value}</p>
                        <p className="text-[11px] text-[#756F66] mt-1.5 flex items-center gap-1">
                          <TrendingUp className="w-3 h-3 text-[#9A7C45]" /> {sub}
                        </p>
                      </div>
                    )))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 bg-[#FAF8F5] border border-[#E4DDD2] p-6">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.24em] text-[#9A7C45]">
                        {IS_DEMO_MODE ? 'Illustrative Trend' : `Live ${salesPeriod} Sales`}
                      </p>
                      <h3 className="font-serif text-2xl text-[#121211]">
                        Revenue Overview
                      </h3>
                    </div>
                  </div>
                  <div className="h-72 w-full">
                    {!IS_DEMO_MODE && salesSeries.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-xs text-[#756F66]">
                        No paid order data in the selected range yet.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={IS_DEMO_MODE ? REVENUE_CHART_DATA : salesSeries}>
                          <defs>
                            <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#BFA065" stopOpacity={0.35} />
                              <stop offset="95%" stopColor="#BFA065" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#EAE4DA" vertical={false} />
                          <XAxis dataKey={IS_DEMO_MODE ? 'month' : 'label'} stroke="#756F66" fontSize={11} tickLine={false} axisLine={false} />
                          <YAxis stroke="#756F66" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v / 1000}k`} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#121211',
                              border: '1px solid #BFA065',
                              color: '#FAF8F5',
                              fontSize: '12px',
                            }}
                            formatter={(val) => [formatPrice(val), 'Revenue']}
                          />
                          <Area
                            type="monotone"
                            dataKey="revenue"
                            stroke="#9A7C45"
                            strokeWidth={2}
                            fill="url(#goldFill)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-4 bg-[#FAF8F5] border border-[#E4DDD2] p-6 flex flex-col">
                  <p className="text-[10px] uppercase tracking-[0.24em] text-[#9A7C45]">Mix</p>
                  <h3 className="font-serif text-2xl text-[#121211] mb-4">
                    {IS_DEMO_MODE ? 'Collection Share' : 'Top Categories'}
                  </h3>
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={
                            IS_DEMO_MODE
                              ? CATEGORY_SPLIT_DATA
                              : (productAnalytics?.topCategories || []).map((c) => ({
                                  name: c.category,
                                  value: c.revenue || c.quantitySold || 1,
                                }))
                          }
                          dataKey="value"
                          nameKey="name"
                          innerRadius={54}
                          outerRadius={82}
                          paddingAngle={3}
                        >
                          {(IS_DEMO_MODE ? CATEGORY_SPLIT_DATA : productAnalytics?.topCategories || []).map((_, idx) => (
                            <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="space-y-2 mt-auto pt-4 border-t border-[#E4DDD2] text-xs">
                    {(IS_DEMO_MODE ? CATEGORY_SPLIT_DATA : productAnalytics?.topCategories || []).map((d, idx) => (
                      <li key={d.name || d.category} className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-[#32302C]">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                          {d.name || d.category}
                        </span>
                        <span className="font-medium text-[#121211]">
                          {IS_DEMO_MODE ? `${d.value}%` : formatPrice(d.revenue)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Recent Orders preview */}
              <div className="bg-[#FAF8F5] border border-[#E4DDD2] overflow-hidden">
                <div className="px-6 py-4 border-b border-[#E4DDD2] flex items-center justify-between">
                  <h3 className="font-serif text-2xl text-[#121211]">Recent Orders</h3>
                  <button
                    onClick={() => setTab('orders')}
                    className="text-[10px] uppercase tracking-[0.2em] text-[#9A7C45] hover:text-[#121211] cursor-pointer"
                  >
                    Manage All →
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F3EFE9] text-[10px] uppercase tracking-[0.2em] text-[#756F66]">
                      <tr>
                        <th className="px-6 py-3.5">Order ID</th>
                        <th className="px-6 py-3.5">Customer</th>
                        <th className="px-6 py-3.5">Payment</th>
                        <th className="px-6 py-3.5">Total</th>
                        <th className="px-6 py-3.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4DDD2]">
                      {(IS_DEMO_MODE ? orders.slice(0, 5) : orderAnalytics?.recentOrders || []).map((o) => (
                        <tr key={o.id} className="hover:bg-[#F7F4EF]">
                          <td className="px-6 py-4 font-medium">{o.orderNumber || o.id}</td>
                          <td className="px-6 py-4">{o.customerName || o.customer?.fullName}</td>
                          <td className="px-6 py-4 uppercase text-[#756F66]">
                            {o.paymentMethod} {o.paymentStatus ? `· ${o.paymentStatus}` : ''}
                          </td>
                          <td className="px-6 py-4 font-medium">{formatPrice(o.total)}</td>
                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] border ${STATUS_STYLES[o.status] || ''}`}>
                              {o.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ============ ORDERS ============ */}
          {tab === 'orders' && (
            <div className="bg-[#FAF8F5] border border-[#E4DDD2] overflow-hidden">
              {liveOrdersError && !IS_DEMO_MODE && (
                <p className="px-6 py-4 text-sm text-rose-700">{liveOrdersError}</p>
              )}
              <div className="p-4 border-b border-[#E4DDD2] flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search by order number (e.g. SD-2026-...)..."
                  className="flex-1 px-3 py-2 text-xs bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none"
                />
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="px-3 py-2 text-xs bg-transparent border border-[#CFC6B7] focus:border-[#121211] outline-none"
                >
                  <option value="">All Statuses</option>
                  {Object.keys(STATUS_STYLES).map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F3EFE9] text-[10px] uppercase tracking-[0.2em] text-[#756F66]">
                    <tr>
                      <th className="px-6 py-4">Order</th>
                      <th className="px-6 py-4">Client</th>
                      <th className="px-6 py-4">Items</th>
                      <th className="px-6 py-4">Total</th>
                      <th className="px-6 py-4">Status Update</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4DDD2]">
                    {displayedOrders.map((o) => {
                      const oid = o._id || o.id
                      const onum = o.orderNumber || o.id
                      const addr = o.shippingAddress || o.customer || {}
                      return (
                        <tr key={oid} className="hover:bg-[#F7F4EF]">
                          <td className="px-6 py-4">
                            <p className="font-medium text-[#121211]">{onum}</p>
                            <p className="text-[10px] text-[#756F66]">
                              {new Date(o.orderDate || o.createdAt || o.date).toLocaleDateString('en-IN')}
                            </p>
                          </td>
                          <td className="px-6 py-4">
                            <p className="font-medium">{addr.fullName}</p>
                            <p className="text-[10px] text-[#756F66]">{addr.city || addr.email}</p>
                          </td>
                          <td className="px-6 py-4 text-[#5B554C]">
                            <p>{o.items?.length || 0} piece(s)</p>
                            <p className="text-[10px] uppercase text-[#756F66]">
                              {o.paymentMethod} · {o.paymentStatus || 'Pending'}
                            </p>
                          </td>
                          <td className="px-6 py-4 font-medium">{formatPrice(o.total)}</td>
                          <td className="px-6 py-4">
                            <select
                              value={o.status}
                              onChange={async (e) => {
                                const next = e.target.value
                                if (!IS_DEMO_MODE && liveOrders) {
                                  try {
                                    const res = await api.orders.updateStatus(oid, next)
                                    setLiveOrders((prev) =>
                                      prev.map((x) => ((x._id || x.id) === oid ? res.order : x))
                                    )
                                    showToast(`Order ${onum} marked as ${next}.`)
                                  } catch (err) {
                                    showToast(err.message || 'Invalid status update.', 'error')
                                  }
                                } else {
                                  updateOrderStatus(oid, next)
                                  showToast(`Order ${onum} marked as ${next}.`)
                                }
                              }}
                              className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] border outline-none cursor-pointer ${STATUS_STYLES[o.status] || ''}`}
                            >
                              {Object.keys(STATUS_STYLES).map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ============ PRODUCTS CRUD ============ */}
          {tab === 'products' && (
            <div className="bg-[#FAF8F5] border border-[#E4DDD2] overflow-hidden">
              {productsError && <p className="px-6 py-4 text-sm text-rose-700">{productsError}</p>}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F3EFE9] text-[10px] uppercase tracking-[0.2em] text-[#756F66]">
                    <tr>
                      <th className="px-6 py-4">Piece</th>
                      <th className="px-6 py-4">Collection</th>
                      <th className="px-6 py-4">Price</th>
                      <th className="px-6 py-4">Stock</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4DDD2]">
                    {productsLoading && (
                      <tr><td colSpan={5} className="px-6 py-6 text-center text-[#756F66]">Loading products…</td></tr>
                    )}
                    {!productsLoading && !productsError && products.length === 0 && (
                      <tr><td colSpan={5} className="px-6 py-6 text-center text-[#756F66]">No products in the catalog.</td></tr>
                    )}
                    {products.map((p) => (
                      <tr key={p.id} className="hover:bg-[#F7F4EF]">
                        <td className="px-6 py-3 flex items-center gap-3">
                          <img src={p.image} alt={p.name} className="w-11 h-14 object-cover object-top bg-[#EFEAE2]" />
                          <div>
                            <p className="font-serif text-base text-[#121211]">{p.name}</p>
                            <p className="text-[10px] text-[#756F66]">
                              {p.sku}{p.isActive === false ? ' · Archived' : ''}
                            </p>
                          </div>
                        </td>
                        <td className="px-6 py-3 capitalize text-[#5B554C]">
                          {p.collection} · {p.category}
                        </td>
                        <td className="px-6 py-3 font-medium">{formatPrice(p.price)}</td>
                        <td className="px-6 py-3">
                          <span className={`px-2 py-0.5 text-[10px] ${p.stock <= 10 ? 'bg-rose-50 text-rose-700' : 'bg-[#F3EFE9] text-[#32302C]'}`}>
                            {p.stock} units
                          </span>
                        </td>
                        <td className="px-6 py-3 text-right space-x-2 whitespace-nowrap">
                          <button
                            onClick={() => openEditModal(p)}
                            className="p-2 border border-[#D8CFC1] hover:border-[#121211] cursor-pointer"
                            aria-label="Edit product"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={async () => {
                              try {
                                if (p.isActive === false) {
                                  await updateProduct(p.id, { isActive: true })
                                  showToast(`Restored "${p.name}".`)
                                } else {
                                  await deleteProduct(p.id)
                                  showToast(`Archived "${p.name}".`, 'info')
                                }
                              } catch (error) {
                                showToast(error.message || 'Could not update product.', 'error')
                              }
                            }}
                            className="p-2 border border-[#D8CFC1] hover:border-rose-600 hover:text-rose-700 cursor-pointer"
                            aria-label={p.isActive === false ? 'Restore product' : 'Archive product'}
                          >
                            {p.isActive === false ? '↺' : <Trash2 className="w-3.5 h-3.5" />}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ============ INVENTORY ANALYTICS ============ */}
          {tab === 'inventory' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Active SKUs', val: IS_DEMO_MODE ? products.length : inventoryAnalytics?.totalProducts || 0 },
                  { label: 'Total Stock Units', val: IS_DEMO_MODE ? products.reduce((s, p) => s + p.stock, 0) : inventoryAnalytics?.totalUnits || 0 },
                  { label: 'Low Stock Alerts', val: IS_DEMO_MODE ? products.filter((p) => p.stock > 0 && p.stock <= 10).length : inventoryAnalytics?.lowStockCount || 0 },
                  { label: 'Out of Stock', val: IS_DEMO_MODE ? products.filter((p) => p.stock === 0).length : inventoryAnalytics?.outOfStockCount || 0 },
                ].map((c) => (
                  <div key={c.label} className="bg-[#FAF8F5] border border-[#E4DDD2] p-5">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-[#756F66]">{c.label}</p>
                    <p className="font-serif text-3xl text-[#121211] mt-2">{c.val}</p>
                  </div>
                ))}
              </div>
              {!IS_DEMO_MODE && inventoryAnalytics && (
                <div className="bg-[#FAF8F5] border border-[#E4DDD2] p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-2xl text-[#121211]">Stock Alerts</h3>
                    <span className="text-xs text-[#756F66]">
                      Retail Stock Value: <strong className="text-[#121211]">{formatPrice(inventoryAnalytics.retailInventoryValue)}</strong>
                    </span>
                  </div>
                  {[...(inventoryAnalytics.outOfStockProducts || []), ...(inventoryAnalytics.lowStockProducts || [])].length === 0 ? (
                    <p className="text-xs text-[#756F66]">All products have healthy stock levels.</p>
                  ) : (
                    <ul className="divide-y divide-[#E4DDD2] text-xs">
                      {[...(inventoryAnalytics.outOfStockProducts || []), ...(inventoryAnalytics.lowStockProducts || [])].map((p) => (
                        <li key={p.id} className="py-2.5 flex items-center justify-between">
                          <span>{p.name} <span className="text-[#756F66]">({p.sku})</span></span>
                          <span className={`px-2 py-0.5 text-[10px] ${p.stock === 0 ? 'bg-rose-100 text-rose-800' : 'bg-amber-50 text-amber-800'}`}>
                            {p.stock === 0 ? 'Out of Stock' : `${p.stock} left`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ============ CUSTOMERS ============ */}
          {tab === 'customers' && (
            <div className="bg-[#FAF8F5] border border-[#E4DDD2] overflow-hidden">
              {liveCustomersError && !IS_DEMO_MODE && (
                <p className="px-6 py-4 text-sm text-rose-700">{liveCustomersError}</p>
              )}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F3EFE9] text-[10px] uppercase tracking-[0.2em] text-[#756F66]">
                    <tr>
                      <th className="px-6 py-4">Client Name</th>
                      <th className="px-6 py-4">Contact</th>
                      <th className="px-6 py-4">Orders</th>
                      <th className="px-6 py-4">Lifetime Spend</th>
                      <th className="px-6 py-4">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4DDD2]">
                    {displayedCustomers.map((c) => (
                      <tr key={c.id} className="hover:bg-[#F7F4EF]">
                        <td className="px-6 py-4 font-serif text-base">{c.fullName}</td>
                        <td className="px-6 py-4">
                          <p>{c.email}</p>
                          <p className="text-[10px] text-[#756F66]">{c.phone}</p>
                        </td>
                        <td className="px-6 py-4">{c.ordersCount}</td>
                        <td className="px-6 py-4 font-medium">{formatPrice(c.totalSpent)}</td>
                        <td className="px-6 py-4 text-[#756F66]">{c.joinedAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ============ OFFERS / COUPONS ============ */}
          {tab === 'offers' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-4">
                {couponsError && <p className="text-sm text-rose-700">{couponsError}</p>}
                {coupons.map((c) => (
                  <div
                    key={c.code}
                    className="bg-[#FAF8F5] border border-[#E4DDD2] p-5 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-serif text-2xl text-[#121211] tracking-wider">{c.code}</p>
                      <p className="text-xs text-[#756F66] mt-0.5">{c.description}</p>
                      <p className="text-[10px] uppercase tracking-[0.18em] text-[#9A7C45] mt-1">
                        {c.discountPercent}% off · Min {formatPrice(c.minOrder)}
                      </p>
                    </div>
                    <button
                      onClick={() => handleToggleCoupon(c)}
                      className={`px-4 py-2 text-[10px] uppercase tracking-[0.2em] border cursor-pointer ${
                        c.active
                          ? 'bg-[#121211] text-[#D8C39E] border-[#121211]'
                          : 'border-[#CFC6B7] text-[#756F66]'
                      }`}
                    >
                      {c.active ? 'Active' : 'Paused'}
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddCoupon} className="lg:col-span-5 bg-[#FAF8F5] border border-[#E4DDD2] p-6 space-y-4 self-start">
                <h3 className="font-serif text-2xl text-[#121211]">Create Privilege Code</h3>
                <input
                  required
                  value={couponForm.code}
                  onChange={(e) => setCouponForm((p) => ({ ...p, code: e.target.value }))}
                  placeholder="Code (e.g. FESTIVE15)"
                  className="w-full px-3.5 py-2.5 text-xs border border-[#CFC6B7] outline-none uppercase"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    type="number"
                    min={1}
                    max={80}
                    value={couponForm.discountPercent}
                    onChange={(e) => setCouponForm((p) => ({ ...p, discountPercent: e.target.value }))}
                    placeholder="Discount %"
                    className="w-full px-3.5 py-2.5 text-xs border border-[#CFC6B7] outline-none"
                  />
                  <input
                    required
                    type="number"
                    min={0}
                    value={couponForm.minOrder}
                    onChange={(e) => setCouponForm((p) => ({ ...p, minOrder: e.target.value }))}
                    placeholder="Min Order ₹"
                    className="w-full px-3.5 py-2.5 text-xs border border-[#CFC6B7] outline-none"
                  />
                </div>
                <input
                  required
                  value={couponForm.description}
                  onChange={(e) => setCouponForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Description"
                  className="w-full px-3.5 py-2.5 text-xs border border-[#CFC6B7] outline-none"
                />
                <button
                  type="submit"
                  className="w-full py-3 bg-[#121211] text-[#FAF8F5] text-[10px] uppercase tracking-[0.22em] cursor-pointer"
                >
                  Save Coupon
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* Add / Edit Product Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-[#121211]/55 backdrop-blur-[2px]"
            onClick={() => setProductModalOpen(false)}
          />
          <form
            onSubmit={handleSaveProduct}
            className="relative w-full max-w-lg bg-[#FAF8F5] border border-[#E4DDD2] shadow-2xl p-6 sm:p-8 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#E4DDD2] pb-3">
              <h3 className="font-serif text-2xl text-[#121211]">
                {editingProduct ? 'Edit Piece' : 'Add New Piece'}
              </h3>
              <button type="button" onClick={() => setProductModalOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-[0.18em] text-[#756F66]">Name *</label>
              <input required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="w-full mt-1 px-3.5 py-2.5 text-sm border border-[#CFC6B7] outline-none" />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-[0.18em] text-[#756F66]">SKU *</label>
              <input required value={form.sku} onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))} className="w-full mt-1 px-3.5 py-2.5 text-sm border border-[#CFC6B7] outline-none" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] uppercase tracking-[0.18em] text-[#756F66]">Collection</label>
                <select value={form.collection} onChange={(e) => setForm((p) => ({ ...p, collection: e.target.value, category: e.target.value === 'kids' ? 'girls' : 'western' }))} className="w-full mt-1 px-3 py-2.5 text-sm border border-[#CFC6B7] bg-[#FAF8F5]">
                  <option value="women">Women</option>
                  <option value="kids">Kids (1–12Y)</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-[0.18em] text-[#756F66]">Category</label>
                <select value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className="w-full mt-1 px-3 py-2.5 text-sm border border-[#CFC6B7] bg-[#FAF8F5]">
                  {form.collection === 'women' ? (
                    <>
                      <option value="western">Western</option>
                      <option value="ethnic">Ethnic</option>
                    </>
                  ) : (
                    <>
                      <option value="girls">Girls</option>
                      <option value="boys">Boys</option>
                      <option value="festive">Sibling Sets</option>
                    </>
                  )}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] uppercase tracking-[0.18em] text-[#756F66]">Price (₹)</label>
                <input required type="number" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} className="w-full mt-1 px-3 py-2.5 text-sm border border-[#CFC6B7]" />
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-[0.18em] text-[#756F66]">MRP (₹)</label>
                <input type="number" value={form.originalPrice} onChange={(e) => setForm((p) => ({ ...p, originalPrice: e.target.value }))} className="w-full mt-1 px-3 py-2.5 text-sm border border-[#CFC6B7]" />
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-[0.18em] text-[#756F66]">Stock</label>
                <input required type="number" value={form.stock} onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))} className="w-full mt-1 px-3 py-2.5 text-sm border border-[#CFC6B7]" />
              </div>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] uppercase tracking-[0.18em] text-[#756F66] block">
                Product Images (Cloudinary Multi-Upload)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <label className="px-3.5 py-2 border border-[#121211] text-[10px] uppercase tracking-[0.18em] inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#121211] hover:text-[#FAF8F5] transition-colors">
                  <Upload className="w-3.5 h-3.5" /> Select Images
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleSelectImageFiles}
                    className="hidden"
                  />
                </label>
                {selectedFiles.length > 0 && (
                  <button
                    type="button"
                    onClick={handleUploadSelectedImages}
                    disabled={uploadingImages}
                    className="px-3.5 py-2 bg-[#BFA065] text-[#121211] text-[10px] uppercase tracking-[0.18em] font-medium cursor-pointer disabled:opacity-60"
                  >
                    {uploadingImages
                      ? 'Uploading...'
                      : `Upload ${selectedFiles.length} File(s)`}
                  </button>
                )}
              </div>

              {filePreviews.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {filePreviews.map((fp, idx) => (
                    <div key={idx} className="relative w-14 h-18 border border-[#D8C39E] overflow-hidden">
                      <img src={fp.url} alt={fp.name} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFiles((p) => p.filter((_, i) => i !== idx))
                          setFilePreviews((p) => p.filter((_, i) => i !== idx))
                        }}
                        className="absolute top-0.5 right-0.5 w-4 h-4 bg-[#121211]/80 text-white text-[10px] flex items-center justify-center cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {(form.gallery?.length > 0 || form.image) && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {(form.gallery?.length ? form.gallery : [form.image]).filter(Boolean).map((url) => {
                    const asset = (form.imageAssets || []).find((a) => a.url === url)
                    const isMain = form.image === url
                    return (
                      <div
                        key={url}
                        className={`relative w-16 h-20 border ${
                          isMain ? 'border-[#121211] ring-1 ring-[#121211]' : 'border-[#CFC6B7]'
                        } overflow-hidden group`}
                      >
                        <img
                          src={url}
                          alt="Product"
                          onClick={() => setForm((p) => ({ ...p, image: url }))}
                          title="Click to set as main image"
                          className="w-full h-full object-cover cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveUploadedImage(url, asset?.publicId)}
                          className="absolute top-0.5 right-0.5 w-4 h-4 bg-rose-700 text-white text-[10px] flex items-center justify-center cursor-pointer"
                          aria-label="Remove image"
                        >
                          ×
                        </button>
                        {isMain && (
                          <span className="absolute bottom-0 inset-x-0 bg-[#121211]/80 text-[#D8C39E] text-[8px] uppercase text-center py-0.5">
                            Main
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

              <input
                value={form.image}
                onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
                placeholder="Primary image URL or path"
                className="w-full px-3.5 py-2 text-xs border border-[#CFC6B7]"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-[0.18em] text-[#756F66]">Description</label>
              <textarea rows={3} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="w-full mt-1 px-3.5 py-2.5 text-sm border border-[#CFC6B7]" />
            </div>
            <button type="submit" className="w-full py-3.5 bg-[#121211] text-[#FAF8F5] text-[11px] uppercase tracking-[0.24em] cursor-pointer">
              {editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
