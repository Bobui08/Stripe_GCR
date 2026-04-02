export const routes = {
  home: '/',
  signIn: '/sign-in',
  dashboard: '/dashboard',
  billing: '/dashboard/billing',
  billingSuccess: '/dashboard/billing/success',
  billingCancelled: '/dashboard/billing/cancelled',
  health: '/api/health',
  apiStripeCheckout: '/api/stripe/checkout',
  apiStripeDebug: '/api/stripe/debug',
  apiStripeWebhook: '/api/webhooks/stripe',
} as const;

export const siteNavigation = [
  { href: routes.home, label: 'Tổng quan' },
  { href: routes.dashboard, label: 'Bảng điều khiển' },
  { href: routes.billing, label: 'Thanh toán' },
] as const;

export const dashboardNavigation = [
  { href: routes.dashboard, label: 'Tổng quan' },
  { href: routes.billing, label: 'Thanh toán' },
  { href: routes.health, label: 'API kiểm tra' },
] as const;
