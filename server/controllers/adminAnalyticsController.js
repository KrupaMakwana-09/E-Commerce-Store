import Order, { ORDER_STATUSES } from '../models/Order.js'
import Product from '../models/Product.js'
import User from '../models/User.js'
import { asyncHandler } from '../middleware/errorHandler.js'

const LOW_STOCK_THRESHOLD = 10
const REVENUE_MATCH = {
  status: { $ne: 'Cancelled' },
  paymentStatus: 'Paid',
}

function parseDateRange(query) {
  const { startDate, endDate } = query || {}
  const match = {}

  if (startDate) {
    const start = new Date(startDate)
    if (Number.isNaN(start.getTime())) {
      return { ok: false, message: 'Invalid startDate format.' }
    }
    match.$gte = start
  }

  if (endDate) {
    const end = new Date(endDate)
    if (Number.isNaN(end.getTime())) {
      return { ok: false, message: 'Invalid endDate format.' }
    }
    end.setHours(23, 59, 59, 999)
    match.$lte = end
  }

  if (match.$gte && match.$lte && match.$gte > match.$lte) {
    return { ok: false, message: 'startDate cannot be after endDate.' }
  }

  return {
    ok: true,
    dateFilter: Object.keys(match).length > 0 ? { createdAt: match } : {},
  }
}

/**
 * GET /api/admin/analytics/overview
 */
export const getOverviewAnalytics = asyncHandler(async (req, res) => {
  const parsed = parseDateRange(req.query)
  if (!parsed.ok) return res.status(400).json({ success: false, message: parsed.message })

  const now = new Date()
  const last30Start = new Date(now.getTime() - 30 * 86400000)
  const prev30Start = new Date(now.getTime() - 60 * 86400000)

  const [
    revenueAgg,
    statusAgg,
    totalCustomers,
    totalProducts,
    lowStockProducts,
    outOfStockProducts,
    current30Agg,
    prev30Agg,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { ...REVENUE_MATCH, ...parsed.dateFilter } },
      { $group: { _id: null, totalRevenue: { $sum: '$total' }, paidOrders: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: parsed.dateFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    User.countDocuments({ role: 'user' }),
    Product.countDocuments({ isActive: { $ne: false } }),
    Product.countDocuments({ isActive: { $ne: false }, stock: { $gt: 0, $lte: LOW_STOCK_THRESHOLD } }),
    Product.countDocuments({ isActive: { $ne: false }, stock: 0 }),
    Order.aggregate([
      { $match: { ...REVENUE_MATCH, createdAt: { $gte: last30Start } } },
      { $group: { _id: null, total: { $sum: '$total' } } },
    ]),
    Order.aggregate([
      { $match: { ...REVENUE_MATCH, createdAt: { $gte: prev30Start, $lt: last30Start } } },
      { $group: { _id: null, total: { $sum: '$total' } } },
    ]),
  ])

  const statusCounts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]))
  let totalOrders = 0
  for (const row of statusAgg) {
    statusCounts[row._id] = row.count
    totalOrders += row.count
  }

  const totalRevenue = revenueAgg[0]?.totalRevenue || 0
  const curr30 = current30Agg[0]?.total || 0
  const prev30 = prev30Agg[0]?.total || 0
  const revenueGrowthPercent =
    prev30 > 0 ? Number((((curr30 - prev30) / prev30) * 100).toFixed(1)) : null

  return res.status(200).json({
    success: true,
    overview: {
      totalRevenue,
      paidOrders: revenueAgg[0]?.paidOrders || 0,
      revenueGrowthPercent,
      totalOrders,
      totalCustomers,
      totalProducts,
      pendingOrders: statusCounts.Pending + statusCounts.Confirmed + statusCounts.Processing,
      deliveredOrders: statusCounts.Delivered,
      cancelledOrders: statusCounts.Cancelled,
      lowStockProducts,
      outOfStockProducts,
      statusCounts,
    },
  })
})

/**
 * GET /api/admin/analytics/sales?period=daily|weekly|monthly|yearly
 */
export const getSalesAnalytics = asyncHandler(async (req, res) => {
  const parsed = parseDateRange(req.query)
  if (!parsed.ok) return res.status(400).json({ success: false, message: parsed.message })

  const period = ['daily', 'weekly', 'monthly', 'yearly'].includes(req.query.period)
    ? req.query.period
    : 'monthly'

  const FORMAT_MAP = {
    daily: '%Y-%m-%d',
    weekly: '%G-W%V',
    monthly: '%Y-%m',
    yearly: '%Y',
  }

  const rows = await Order.aggregate([
    { $match: { ...REVENUE_MATCH, ...parsed.dateFilter } },
    {
      $group: {
        _id: { $dateToString: { format: FORMAT_MAP[period], date: '$createdAt' } },
        revenue: { $sum: '$total' },
        orders: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ])

  return res.status(200).json({
    success: true,
    period,
    series: rows.map((r) => ({ label: r._id, revenue: r.revenue, orders: r.orders })),
  })
})

/**
 * GET /api/admin/analytics/orders
 */
export const getOrderAnalytics = asyncHandler(async (req, res) => {
  const parsed = parseDateRange(req.query)
  if (!parsed.ok) return res.status(400).json({ success: false, message: parsed.message })

  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10))

  const [distRows, recentOrders] = await Promise.all([
    Order.aggregate([
      { $match: parsed.dateFilter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [
                { $and: [{ $ne: ['$status', 'Cancelled'] }, { $eq: ['$paymentStatus', 'Paid'] }] },
                '$total',
                0,
              ],
            },
          },
        },
      },
    ]),
    Order.find(parsed.dateFilter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .select('orderNumber shippingAddress.fullName total paymentMethod paymentStatus status createdAt'),
  ])

  const statusDistribution = ORDER_STATUSES.map((status) => {
    const found = distRows.find((r) => r._id === status)
    return { status, count: found?.count || 0, revenue: found?.revenue || 0 }
  })

  const totalOrders = statusDistribution.reduce((s, r) => s + r.count, 0)

  return res.status(200).json({
    success: true,
    totalOrders,
    statusDistribution,
    recentOrders: recentOrders.map((o) => ({
      id: o._id.toString(),
      orderNumber: o.orderNumber,
      customerName: o.shippingAddress?.fullName || 'Client',
      total: o.total,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      status: o.status,
      createdAt: o.createdAt,
    })),
  })
})

/**
 * GET /api/admin/analytics/products
 */
export const getProductAnalytics = asyncHandler(async (req, res) => {
  const parsed = parseDateRange(req.query)
  if (!parsed.ok) return res.status(400).json({ success: false, message: parsed.message })

  const [salesAgg, allProducts] = await Promise.all([
    Order.aggregate([
      { $match: { ...REVENUE_MATCH, ...parsed.dateFilter } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          quantitySold: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.itemSubtotal' },
        },
      },
    ]),
    Product.find({ isActive: { $ne: false } }).select('name sku category collection stock price'),
  ])

  const salesMap = new Map(salesAgg.map((s) => [String(s._id), s]))
  const categoryMap = new Map()

  const enriched = allProducts.map((p) => {
    const s = salesMap.get(p._id.toString())
    const quantitySold = s?.quantitySold || 0
    const revenue = s?.revenue || 0

    const catKey = p.category || p.collection || 'Uncategorized'
    const prevCat = categoryMap.get(catKey) || { category: catKey, quantitySold: 0, revenue: 0 }
    categoryMap.set(catKey, {
      category: catKey,
      quantitySold: prevCat.quantitySold + quantitySold,
      revenue: prevCat.revenue + revenue,
    })

    return {
      id: p._id.toString(),
      name: p.name,
      sku: p.sku,
      category: p.category,
      stock: p.stock,
      price: p.price,
      quantitySold,
      revenue,
    }
  })

  const bestSelling = [...enriched].sort((a, b) => b.quantitySold - a.quantitySold).slice(0, 5)
  const leastSelling = [...enriched].sort((a, b) => a.quantitySold - b.quantitySold).slice(0, 5)
  const topCategories = [...categoryMap.values()].sort((a, b) => b.revenue - a.revenue)
  const lowStockAlerts = enriched.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD)
  const outOfStockAlerts = enriched.filter((p) => p.stock === 0)

  return res.status(200).json({
    success: true,
    bestSelling,
    leastSelling,
    topCategories,
    lowStockAlerts,
    outOfStockAlerts,
  })
})

/**
 * GET /api/admin/analytics/customers
 */
export const getCustomerAnalytics = asyncHandler(async (req, res) => {
  const parsed = parseDateRange(req.query)
  if (!parsed.ok) return res.status(400).json({ success: false, message: parsed.message })

  const last30Start = new Date(Date.now() - 30 * 86400000)

  const [totalCustomers, newCustomers, recentRegistrations, orderStats] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    User.countDocuments({
      role: 'user',
      ...(Object.keys(parsed.dateFilter).length > 0 ? parsed.dateFilter : { createdAt: { $gte: last30Start } }),
    }),
    User.find({ role: 'user' }).sort({ createdAt: -1 }).limit(10).select('fullName createdAt'),
    Order.aggregate([
      { $match: { ...REVENUE_MATCH, ...parsed.dateFilter } },
      {
        $group: {
          _id: '$user',
          ordersCount: { $sum: 1 },
          totalSpent: { $sum: '$total' },
        },
      },
      { $sort: { totalSpent: -1 } },
    ]),
  ])

  const returningCustomers = orderStats.filter((c) => c.ordersCount >= 2).length
  const topIds = orderStats.slice(0, 10).map((c) => c._id)
  const topUsers = topIds.length
    ? await User.find({ _id: { $in: topIds } }).select('fullName createdAt')
    : []
  const userMap = new Map(topUsers.map((u) => [u._id.toString(), u]))

  const topCustomers = orderStats.slice(0, 10).map((c) => {
    const u = userMap.get(String(c._id))
    return {
      id: String(c._id),
      fullName: u?.fullName || 'Client',
      ordersCount: c.ordersCount,
      totalSpent: c.totalSpent,
      joinedAt: u?.createdAt || null,
    }
  })

  return res.status(200).json({
    success: true,
    totalCustomers,
    newCustomers,
    returningCustomers,
    topCustomers,
    recentRegistrations: recentRegistrations.map((u) => ({
      id: u._id.toString(),
      fullName: u.fullName,
      joinedAt: u.createdAt,
    })),
  })
})

/**
 * GET /api/admin/analytics/inventory
 */
export const getInventoryAnalytics = asyncHandler(async (_req, res) => {
  const products = await Product.find({ isActive: { $ne: false } })
    .select('name sku category stock price')
    .sort({ stock: 1 })

  let totalUnits = 0
  let retailInventoryValue = 0
  const lowStockProducts = []
  const outOfStockProducts = []

  for (const p of products) {
    totalUnits += p.stock
    retailInventoryValue += p.stock * p.price
    const item = {
      id: p._id.toString(),
      name: p.name,
      sku: p.sku,
      category: p.category,
      stock: p.stock,
      price: p.price,
    }
    if (p.stock === 0) outOfStockProducts.push(item)
    else if (p.stock <= LOW_STOCK_THRESHOLD) lowStockProducts.push(item)
  }

  return res.status(200).json({
    success: true,
    totalProducts: products.length,
    totalUnits,
    retailInventoryValue,
    lowStockCount: lowStockProducts.length,
    outOfStockCount: outOfStockProducts.length,
    lowStockProducts,
    outOfStockProducts,
  })
})
