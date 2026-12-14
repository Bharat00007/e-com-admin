import React from 'react';
import { CheckCircle2, Circle, AlertTriangle, XCircle, RotateCcw } from 'lucide-react';

export interface SimpleStatusInfo {
  label: string;
  tone: 'neutral' | 'info' | 'warning' | 'success' | 'danger';
  stepIndex: number; // 0..5 for progress tracker, -1 for terminal exception/cancelled
  isGenuinelyBooked: boolean;
}

export function getSimpleShippingStatus(
  orderStatus: string,
  shipment?: {
    status?: string | null;
    ekartTrackingId?: string | null;
    trackingNumber?: string | null;
    events?: Array<{ rawStatus?: string | null; status?: string | null }>;
  } | null
): SimpleStatusInfo {
  const hasGenuineEkart = Boolean(shipment?.ekartTrackingId && shipment.ekartTrackingId.trim().length > 0);
  const shipStatus = (shipment?.status || '').toUpperCase();
  const latestRaw = (shipment?.events?.[0]?.rawStatus || '').toLowerCase();

  if (shipStatus === 'CANCELLED') {
    return { label: 'Cancelled', tone: 'danger', stepIndex: -1, isGenuinelyBooked: hasGenuineEkart };
  }
  if (orderStatus === 'CANCELLED') {
    return { label: 'Cancelled', tone: 'danger', stepIndex: -1, isGenuinelyBooked: hasGenuineEkart };
  }
  if (shipStatus === 'RTO_INITIATED' || shipStatus === 'RTO_DELIVERED' || shipStatus === 'RETURNED' || orderStatus === 'REFUNDED') {
    return { label: 'Return to Seller', tone: 'warning', stepIndex: -1, isGenuinelyBooked: hasGenuineEkart };
  }
  if (shipStatus === 'FAILED' && !hasGenuineEkart) {
    return { label: 'Booking Failed', tone: 'danger', stepIndex: 1, isGenuinelyBooked: false };
  }
  if (shipStatus === 'NDR' || shipStatus === 'FAILED') {
    return { label: 'Delivery Failed', tone: 'danger', stepIndex: -1, isGenuinelyBooked: hasGenuineEkart };
  }
  if (orderStatus === 'DELIVERED' || shipStatus === 'DELIVERED') {
    return { label: 'Delivered', tone: 'success', stepIndex: 5, isGenuinelyBooked: hasGenuineEkart };
  }
  if (orderStatus === 'OUT_FOR_DELIVERY' || shipStatus === 'OUT_FOR_DELIVERY') {
    return { label: 'Out for Delivery', tone: 'info', stepIndex: 4, isGenuinelyBooked: hasGenuineEkart };
  }
  if (latestRaw.includes('picked up') && shipStatus === 'IN_TRANSIT') {
    return { label: 'Picked Up', tone: 'info', stepIndex: 4, isGenuinelyBooked: hasGenuineEkart };
  }
  if (orderStatus === 'SHIPPED' || shipStatus === 'IN_TRANSIT') {
    return { label: 'In Transit', tone: 'info', stepIndex: 4, isGenuinelyBooked: hasGenuineEkart };
  }
  if (hasGenuineEkart && shipStatus === 'PICKUP_SCHEDULED') {
    return { label: 'Pickup Scheduled', tone: 'info', stepIndex: 3, isGenuinelyBooked: true };
  }
  if (hasGenuineEkart && shipStatus === 'MANIFESTED') {
    return { label: 'Shipment Booked', tone: 'info', stepIndex: 2, isGenuinelyBooked: true };
  }
  if (orderStatus === 'PACKED') {
    return { label: 'Ready to Ship', tone: 'warning', stepIndex: 1, isGenuinelyBooked: false };
  }
  if (orderStatus === 'CONFIRMED') {
    return { label: 'Preparing', tone: 'neutral', stepIndex: 0, isGenuinelyBooked: false };
  }
  return { label: 'New Order', tone: 'neutral', stepIndex: 0, isGenuinelyBooked: false };
}

export const TONE_CLASSES: Record<SimpleStatusInfo['tone'], string> = {
  neutral: 'bg-stone-100 text-stone-700 border-stone-200',
  info: 'bg-sky-50 text-sky-700 border-sky-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
};

const PROGRESS_STEPS = [
  'New Order',
  'Ready to Ship',
  'Shipment Booked',
  'Pickup Scheduled',
  'In Transit',
  'Delivered',
];

export const ShippingProgressTracker: React.FC<{ info: SimpleStatusInfo }> = ({ info }) => {
  if (!info.isGenuinelyBooked && info.stepIndex >= 2) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>Local order status ({info.label}) &mdash; no Ekart shipment or AWB has been booked for this order.</span>
      </div>
    );
  }

  if (info.stepIndex < 0) {
    const Icon =
      info.label === 'Return to Seller'
        ? RotateCcw
        : info.label === 'Cancelled'
          ? XCircle
          : AlertTriangle;
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
        <Icon className="w-4 h-4 shrink-0" />
        <span>Current Status: {info.label}</span>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto pb-1">
      <div className="flex items-center justify-between min-w-[520px] gap-1">
        {PROGRESS_STEPS.map((label, idx) => {
          const completed = idx <= info.stepIndex;
          const isCurrent = idx === info.stepIndex;
          return (
            <React.Fragment key={label}>
              <div className="flex flex-col items-center text-center gap-1 min-w-[72px]">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center border text-[11px] font-bold transition-colors ${
                    completed
                      ? 'bg-[#113C2E] border-[#113C2E] text-white'
                      : 'bg-white border-stone-300 text-stone-400'
                  } ${isCurrent ? 'ring-2 ring-emerald-300' : ''}`}
                >
                  {completed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3 h-3" />}
                </div>
                <span
                  className={`text-[11px] leading-tight ${
                    isCurrent ? 'font-semibold text-[#113C2E]' : completed ? 'text-stone-700' : 'text-stone-400'
                  }`}
                >
                  {label}
                </span>
              </div>
              {idx < PROGRESS_STEPS.length - 1 && (
                <div
                  className={`flex-1 h-0.5 -mt-4 ${
                    idx < info.stepIndex ? 'bg-[#113C2E]' : 'bg-stone-200'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export function formatWeightGramsKg(grams?: number | null): string {
  if (typeof grams !== 'number' || !Number.isFinite(grams) || grams <= 0) {
    return 'Not set';
  }
  const g = Math.round(grams);
  if (g >= 1000) {
    const kg = Number((g / 1000).toFixed(2));
    return `${g.toLocaleString('en-IN')} g (${kg} kg)`;
  }
  return `${g.toLocaleString('en-IN')} g`;
}

export interface BookingValidationCheck {
  label: string;
  valid: boolean;
  hint?: string;
}

export function validateOrderForEkartBooking(
  order: {
    customerNameSnapshot?: string;
    customerPhoneSnapshot?: string;
    items?: Array<{ quantity: number }>;
    calculatedWeight?: {
      valid: boolean;
      finalShipmentWeightGrams: number | null;
      missingWeightItems: Array<{ productName: string; packSizeLabel: string }>;
    };
    shippingAddressSnapshot?: {
      recipientName?: string;
      phone?: string;
      addressLine1?: string;
      city?: string;
      state?: string;
      pincode?: string;
    };
  },
  ekartReady: boolean,
  pickupAlias?: string,
  sellerAddress?: string,
  sellerGstTin?: string
): { allValid: boolean; checks: BookingValidationCheck[] } {
  const addr = order.shippingAddressSnapshot || {};
  const recipient = (addr.recipientName || order.customerNameSnapshot || '').trim();
  const phoneDigits = String(addr.phone || order.customerPhoneSnapshot || '').replace(/\D/g, '');
  const addressOk = Boolean(addr.addressLine1?.trim() && addr.city?.trim() && addr.state?.trim());
  const pinOk = /^[1-9][0-9]{5}$/.test(String(addr.pincode || '').replace(/\D/g, ''));
  const itemsOk = (order.items?.length || 0) > 0;
  const weightOk = Boolean(order.calculatedWeight?.valid && (order.calculatedWeight.finalShipmentWeightGrams ?? 0) > 0);
  const missingNames = (order.calculatedWeight?.missingWeightItems || [])
    .map((m) => `${m.productName}${m.packSizeLabel ? ` (${m.packSizeLabel})` : ''}`)
    .join(', ');
  const warehouseOk = Boolean(pickupAlias?.trim() && sellerAddress?.trim() && sellerGstTin?.trim());

  const checks: BookingValidationCheck[] = [
    { label: 'Recipient name', valid: recipient.length >= 2, hint: 'Add customer name on the order' },
    { label: '10-digit contact number', valid: phoneDigits.length >= 10, hint: 'Valid mobile number required by Ekart' },
    { label: 'Complete delivery address & pincode', valid: addressOk && pinOk, hint: 'Street, city, state, and 6-digit pincode required' },
    {
      label: 'Verified product shipping weights',
      valid: itemsOk && weightOk,
      hint: missingNames
        ? `Missing shipping weight for: ${missingNames}. Update in Products.`
        : 'Every ordered item must have a verified shipping weight',
    },
    { label: 'Pickup warehouse & seller GSTIN', valid: warehouseOk, hint: 'Complete Pickup Alias, Seller Address & GSTIN in Settings' },
    { label: 'Ekart account connected', valid: ekartReady, hint: 'Ekart API credentials must be active on the server' },
  ];

  return {
    allValid: checks.every((c) => c.valid),
    checks,
  };
}

export function toFriendlyShippingError(rawMessage: string): string {
  const msg = rawMessage.toLowerCase();
  if (msg.includes('credentials are not configured') || msg.includes('not_configured')) {
    return 'Ekart is not connected on the server yet. Please ask your developer to add the Ekart API credentials in Vercel environment variables.';
  }
  if (msg.includes('phone')) {
    return 'Customer phone number is missing or invalid. Please ensure a 10-digit mobile number is present before booking.';
  }
  if (msg.includes('pincode')) {
    return 'Delivery pincode is missing or invalid. Please check that the shipping address has a valid 6-digit pincode.';
  }
  if (msg.includes('packed')) {
    return 'This order must be marked "Ready to Ship" before booking with Ekart.';
  }
  if (msg.includes('already booked') || msg.includes('already in progress')) {
    return 'A shipment is already booked or being processed for this order. Refresh to see the latest status.';
  }
  if (msg.includes('timed out') || msg.includes('network')) {
    return 'Ekart took too long to respond. No duplicate shipment was created — please wait a moment and try again.';
  }
  return rawMessage;
}
