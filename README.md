# The Sniff Co. — Enterprise Admin Dashboard

Independent, production-ready Administrator Portal for **The Sniff Co.** e-commerce platform. Built with React 19, TypeScript, Vite, Tailwind CSS v4, and Lucide Icons.

---

## 1. Quick Start

### Prerequisites
- Node.js v20+
- Running backend service (local on port 4000 or production on Vercel)

### Installation & Development
```bash
# Navigate to the admin dashboard directory
cd admin-dashboard

# Install dependencies
npm install

# Start development server on port 5174
npm run dev
```

The portal runs on `http://localhost:5174`.

### Production Build
```bash
# Typecheck and compile production bundle
npm run build

# Preview compiled build locally
npm run preview
```

---

## 2. Environment Configuration

Copy `.env.example` to `.env`:

```env
# API Base URL for direct production requests
VITE_API_BASE_URL=https://e-com-backend-wheat.vercel.app/api/v1

# Proxy Target for Vite local dev server
VITE_PROXY_TARGET=https://e-com-backend-wheat.vercel.app

# Consumer Storefront URL (used for "View Storefront" header link)
VITE_STOREFRONT_URL=http://localhost:5173
```

---

## 3. Administrator Credentials

The portal authenticates via the backend's `/api/v1/auth/admin/login` endpoint using JWT tokens and role verification:

- **Email**: `admin@thesniff.co`
- **Password**: `AdminPassword123!`
- **Role**: `SUPER_ADMIN`

*(The login screen also provides a convenient "Fill Demo Admin Credentials" autofill button for local testing).*

---

## 4. Key Modules & Capabilities

- **Overview Analytics**: Real-time sales, order breakdown, and catalog KPIs.
- **Product Catalog CRUD**: Dynamic variant creation, pricing, image uploads, and status switching (Draft, Active, Archived) with immediate storefront synchronization.
- **Inventory Audit**: Real-time stock decrement/increment with reason logging and strict negative-stock rejection.
- **Orders & Fulfillment**: State machine status progression, address snapshots, carrier assignment, tracking URL generation (Delhivery, BlueDart, DTDC, India Post, Shiprocket), and COD remittance tracking.
- **Shipments**: Dedicated carrier filter views and one-click tracking links.
- **Customer Directory**: Customer profiles, order history, and saved addresses without credential exposure.
- **Promotions & Coupons**: Fixed and percentage promo vouchers with minimum spend and usage caps.
- **Reports & CSV Exports**: Sales trend analytics and streaming CSV downloads (`orders`, `inventory`, `customers`).
- **Store Settings & Diagnostics**: Database, logistics, storage, and SMTP connectivity status.

---

## 5. Deployment

The admin dashboard is an independent Single Page Application (SPA). It can be deployed to Vercel, Netlify, Cloudflare Pages, or AWS S3 + CloudFront:

- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Client Routing**: A `_redirects` file (`/* /index.html 200`) is included in `public/` for automatic SPA fallback.
