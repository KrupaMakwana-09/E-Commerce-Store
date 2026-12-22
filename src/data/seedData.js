export const INITIAL_ORDERS = [
  {
    id: 'SD-2026-1048',
    date: '2026-12-21T14:20:00Z',
    customer: {
      fullName: 'Ananya Sharma',
      email: 'ananya.sharma@example.com',
      phone: '+91 98201 44512',
      address: '14 Pali Hill, Bandra West',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400050',
    },
    items: [
      { productId: 'w-05', name: 'Noor Ivory Zari Anarkali Set', size: 'M', color: 'Ivory & Gold', quantity: 1, price: 6890 },
      { productId: 'k-01', name: 'Celeste Ivory Heirloom Frock', size: '6-7Y', color: 'Ivory Cream', quantity: 1, price: 2690 },
    ],
    subtotal: 9580,
    discount: 958,
    shipping: 0,
    total: 8622,
    paymentMethod: 'upi',
    status: 'Shipped',
  },
  {
    id: 'SD-2026-1047',
    date: '2026-12-20T09:45:00Z',
    customer: {
      fullName: 'Meera Nair',
      email: 'meera.nair@example.com',
      phone: '+91 98450 77821',
      address: '28 Lavelle Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560001',
    },
    items: [
      { productId: 'w-02', name: 'Atelier Ivory Linen Blazer Set', size: 'S', color: 'Warm Ivory', quantity: 1, price: 6290 },
    ],
    subtotal: 6290,
    discount: 0,
    shipping: 0,
    total: 6290,
    paymentMethod: 'card',
    status: 'Delivered',
  },
  {
    id: 'SD-2026-1046',
    date: '2026-12-19T18:10:00Z',
    customer: {
      fullName: 'Riya Kapoor',
      email: 'riya.kapoor@example.com',
      phone: '+91 98111 33490',
      address: '42 Golf Links',
      city: 'New Delhi',
      state: 'Delhi',
      postalCode: '110003',
    },
    items: [
      { productId: 'w-07', name: 'Meher Velvet Sharara Ensemble', size: 'L', color: 'Obsidian & Gold', quantity: 1, price: 8490 },
      { productId: 'k-03', name: 'Aarav Champagne Silk Kurta Set', size: '5-6Y', color: 'Champagne Gold', quantity: 1, price: 2490 },
    ],
    subtotal: 10980,
    discount: 2196,
    shipping: 0,
    total: 8784,
    paymentMethod: 'cod',
    status: 'Processing',
  },
  {
    id: 'SD-2026-1045',
    date: '2026-12-17T11:30:00Z',
    customer: {
      fullName: 'Kavya Reddy',
      email: 'kavya.reddy@example.com',
      phone: '+91 98490 61234',
      address: 'Plot 9, Jubilee Hills',
      city: 'Hyderabad',
      state: 'Telangana',
      postalCode: '500033',
    },
    items: [
      { productId: 'w-06', name: 'Zara Handwoven Organza Saree', size: 'Free Size', color: 'Champagne Gold', quantity: 1, price: 7990 },
    ],
    subtotal: 7990,
    discount: 0,
    shipping: 0,
    total: 7990,
    paymentMethod: 'upi',
    status: 'Confirmed',
  },
]

export const INITIAL_CUSTOMERS = [
  { id: 'c-01', fullName: 'Ananya Sharma', email: 'ananya.sharma@example.com', phone: '+91 98201 44512', ordersCount: 4, totalSpent: 24890, joinedAt: '2026-08-14' },
  { id: 'c-02', fullName: 'Meera Nair', email: 'meera.nair@example.com', phone: '+91 98450 77821', ordersCount: 2, totalSpent: 12180, joinedAt: '2026-09-22' },
  { id: 'c-03', fullName: 'Riya Kapoor', email: 'riya.kapoor@example.com', phone: '+91 98111 33490', ordersCount: 3, totalSpent: 19420, joinedAt: '2026-10-05' },
  { id: 'c-04', fullName: 'Kavya Reddy', email: 'kavya.reddy@example.com', phone: '+91 98490 61234', ordersCount: 1, totalSpent: 7990, joinedAt: '2026-12-01' },
]

export const REVENUE_CHART_DATA = [
  { month: 'Jul', revenue: 142000, orders: 26 },
  { month: 'Aug', revenue: 186000, orders: 34 },
  { month: 'Sep', revenue: 168000, orders: 31 },
  { month: 'Oct', revenue: 264000, orders: 49 },
  { month: 'Nov', revenue: 312000, orders: 58 },
  { month: 'Dec', revenue: 389000, orders: 71 },
]

export const CATEGORY_SPLIT_DATA = [
  { name: 'Women Western', value: 42 },
  { name: 'Women Ethnic', value: 36 },
  { name: 'Kids (1–12Y)', value: 22 },
]
