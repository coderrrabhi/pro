// Real brand marks for payment methods.
//
// Why inline SVG + local assets instead of lucide: lucide has no brand
// icons, which is why the Wallet page showed generic bolts. The marks
// below are the brands' own artwork:
//  - Google Pay "G": Google's official multicolour G (blue #4285F4,
//    green #34A853, yellow #FBBC05, red #EA4335)
//  - PhonePe / Paytm / Bitcoin / Tether / Ethereum / Litecoin / Razorpay:
//    Simple Icons paths (CC0), rendered in each brand's official colour
//  - UPI / BHIM: official NPCI logos, self-hosted under
//    src/assets/payments/ (Wikimedia Commons, free licence) — no
//    third-party hotlinking at runtime
//  - TRON: no open vector mark available, shown as a "TRX" wordmark in
//    TRON red #FF0013
//
// Every mark sits on a small white tile so the brand colours read
// properly on the Wallet page's dark background.

import upiLogo from '@/assets/payments/upi.svg';
import bhimLogo from '@/assets/payments/bhim.svg';

type MarkProps = { className?: string };

function SimpleIcon({ d, fill, className, title }: MarkProps & { d: string; fill: string; title: string }) {
  return (
    <svg viewBox="0 0 24 24" fill={fill} role="img" aria-label={title} className={className}>
      <title>{title}</title>
      <path d={d} />
    </svg>
  );
}

/** Google's multicolour "G" — the real GPay mark, not a single-colour bolt. */
export function GooglePayMark({ className = 'h-5 w-5' }: MarkProps) {
  return (
    <svg viewBox="0 0 24 24" role="img" aria-label="Google Pay" className={className}>
      <title>Google Pay</title>
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"
      />
    </svg>
  );
}

export function PhonePeMark({ className = 'h-5 w-5' }: MarkProps) {
  return (
    <SimpleIcon
      className={className}
      title="PhonePe"
      fill="#5F259F"
      d="M10.206 9.941h2.949v4.692c-.402.201-.938.268-1.34.268-1.072 0-1.609-.536-1.609-1.743V9.941zm13.47 4.816c-1.523 6.449-7.985 10.442-14.433 8.919C2.794 22.154-1.199 15.691.324 9.243 1.847 2.794 8.309-1.199 14.757.324c6.449 1.523 10.442 7.985 8.919 14.433zm-6.231-5.888a.887.887 0 0 0-.871-.871h-1.609l-3.686-4.222c-.335-.402-.871-.536-1.407-.402l-1.274.401c-.201.067-.268.335-.134.469l4.021 3.82H6.386c-.201 0-.335.134-.335.335v.67c0 .469.402.871.871.871h.938v3.217c0 2.413 1.273 3.82 3.418 3.82.67 0 1.206-.067 1.877-.335v2.145c0 .603.469 1.072 1.072 1.072h.938a.432.432 0 0 0 .402-.402V9.874h1.542c.201 0 .335-.134.335-.335v-.67z"
    />
  );
}

export function PaytmMark({ className = 'h-5 w-5' }: MarkProps) {
  return (
    <SimpleIcon
      className={className}
      title="Paytm"
      fill="#002E6E"
      d="M15.85 8.167a.204.204 0 0 0-.04.004c-.68.19-.543 1.148-1.781 1.23h-.12a.23.23 0 0 0-.052.005h-.001a.24.24 0 0 0-.184.235v1.09c0 .134.106.241.237.241h.645v4.623c0 .132.104.238.233.238h1.058a.236.236 0 0 0 .233-.238v-4.623h.6c.13 0 .236-.107.236-.241v-1.09a.239.239 0 0 0-.236-.24h-.612V8.386a.218.218 0 0 0-.216-.22zm4.225 1.17c-.398 0-.762.15-1.042.395v-.124a.238.238 0 0 0-.234-.224h-1.07a.24.24 0 0 0-.236.242v5.92a.24.24 0 0 0 .236.242h1.07c.12 0 .217-.091.233-.209v-4.25a.393.393 0 0 1 .371-.408h.196a.41.41 0 0 1 .226.09.405.405 0 0 1 .145.319v4.074l.004.155a.24.24 0 0 0 .237.241h1.07a.239.239 0 0 0 .235-.23l-.001-4.246c0-.14.062-.266.174-.34a.419.419 0 0 1 .196-.068h.198c.23.02.37.2.37.408.005 1.396.004 2.8.004 4.224a.24.24 0 0 0 .237.241h1.07c.13 0 .236-.108.236-.241v-4.543c0-.31-.034-.442-.08-.577a1.601 1.601 0 0 0-1.51-1.09h-.015a1.58 1.58 0 0 0-1.152.5c-.291-.308-.7-.5-1.153-.5zM.232 9.4A.234.234 0 0 0 0 9.636v5.924c0 .132.096.238.216.241h1.09c.13 0 .237-.107.237-.24l.004-1.658H2.57c.857 0 1.453-.605 1.453-1.481v-1.538c0-.877-.596-1.484-1.453-1.484H.232zm9.032 0a.239.239 0 0 0-.237.241v2.47c0 .94.657 1.608 1.579 1.608h.675s.016 0 .037.004a.253.253 0 0 1 .222.253c0 .13-.096.235-.219.251l-.018.004-.303.006H9.739a.239.239 0 0 0-.236.24v1.09a.24.24 0 0 0 .236.242h1.75c.92 0 1.577-.669 1.577-1.608v-4.56a.239.239 0 0 0-.236-.24h-1.07a.239.239 0 0 0-.236.24c-.005.787 0 1.525 0 2.255a.253.253 0 0 1-.25.25h-.449a.253.253 0 0 1-.25-.255c.005-.754-.005-1.5-.005-2.25a.239.239 0 0 0-.236-.24zm-4.004.006a.232.232 0 0 0-.238.226v1.023c0 .132.113.24.252.24h1.413c.112.017.2.1.213.23v.14c-.013.124-.1.214-.207.224h-.7c-.93 0-1.594.63-1.594 1.515v1.269c0 .88.57 1.506 1.495 1.506h1.94c.348 0 .63-.27.63-.6v-4.136c0-1.004-.508-1.637-1.72-1.637zm-3.713 1.572h.678c.139 0 .25.115.25.256v.836a.253.253 0 0 1-.25.256h-.1c-.192.002-.386 0-.578 0zm4.67 1.977h.445c.139 0 .252.108.252.24v.932a.23.23 0 0 1-.014.076.25.25 0 0 1-.238.164h-.445a.247.247 0 0 1-.252-.24v-.933c0-.132.113-.239.252-.239Z"
    />
  );
}

export function BitcoinMark({ className = 'h-5 w-5' }: MarkProps) {
  return (
    <SimpleIcon
      className={className}
      title="Bitcoin"
      fill="#F7931A"
      d="M23.638 14.904c-1.602 6.43-8.113 10.34-14.542 8.736C2.67 22.05-1.244 15.525.362 9.105 1.962 2.67 8.475-1.243 14.9.358c6.43 1.605 10.342 8.115 8.738 14.548v-.002zm-6.35-4.613c.24-1.59-.974-2.45-2.64-3.03l.54-2.153-1.315-.33-.525 2.107c-.345-.087-.705-.167-1.064-.25l.526-2.127-1.32-.33-.54 2.165c-.285-.067-.565-.132-.84-.2l-1.815-.45-.35 1.407s.975.225.955.236c.535.136.63.486.615.766l-1.477 5.92c-.075.166-.24.406-.614.314.015.02-.96-.24-.96-.24l-.66 1.51 1.71.426.93.242-.54 2.19 1.32.327.54-2.17c.36.1.705.19 1.05.273l-.51 2.154 1.32.33.545-2.19c2.24.427 3.93.257 4.64-1.774.57-1.637-.03-2.58-1.217-3.196.854-.193 1.5-.76 1.68-1.93h.01zm-3.01 4.22c-.404 1.64-3.157.75-4.05.53l.72-2.9c.896.23 3.757.67 3.33 2.37zm.41-4.24c-.37 1.49-2.662.735-3.405.55l.654-2.64c.744.18 3.137.524 2.75 2.084v.006z"
    />
  );
}

export function TetherMark({ className = 'h-5 w-5' }: MarkProps) {
  return (
    <SimpleIcon
      className={className}
      title="Tether (USDT)"
      fill="#26A17B"
      d="M18.7538 10.5176c0 .6251-2.2379 1.1483-5.2381 1.2812l.0028.0007c-.0848.0064-.5233.0325-1.5012.0325-.7778 0-1.33-.0233-1.5237-.0325-3.0059-.1322-5.2495-.6555-5.2495-1.2819s2.2436-1.149 5.2495-1.2834v2.0442c.1965.0142.7594.0474 1.5372.0474.9334 0 1.4008-.0389 1.4849-.0466V9.2356c2.9994.1337 5.2381.657 5.2381 1.282zm5.19.5466L12.1248 22.389a.1803.1803 0 0 1-.2496 0L.0562 11.0635a.1781.1781 0 0 1-.0382-.2079l4.3762-9.1921a.1767.1767 0 0 1 .1626-.1026h14.8878a.1768.1768 0 0 1 .1612.1032l4.3762 9.1922a.1782.1782 0 0 1-.0382.2079zm-4.478-.4038c0-.8068-2.5515-1.4799-5.9473-1.6369V7.195h4.186V4.4055H6.3076V7.195h4.1852v1.8286c-3.4018.1562-5.9601.83-5.9601 1.6376 0 .8075 2.5583 1.4806 5.9601 1.6376v5.8618h3.025v-5.8639c3.394-.1563 5.948-.8295 5.948-1.6363z"
    />
  );
}

export function EthereumMark({ className = 'h-5 w-5' }: MarkProps) {
  return (
    <SimpleIcon
      className={className}
      title="Ethereum"
      fill="#627EEA"
      d="M11.944 17.97L4.58 13.62 11.943 24l7.37-10.38-7.372 4.35h.003zM12.056 0L4.69 12.223l7.365 4.354 7.365-4.35L12.056 0z"
    />
  );
}

export function LitecoinMark({ className = 'h-5 w-5' }: MarkProps) {
  return (
    <SimpleIcon
      className={className}
      title="Litecoin"
      fill="#345D9D"
      d="M12 0a12 12 0 1012 12A12 12 0 0012 0zm-.2617 3.6777h2.584a.3425.3425 0 01.33.4356l-2.0312 6.918 1.9062-.582-.4082 1.3847-1.9238.5605-1.248 4.213h6.6757a.3425.3425 0 01.3282.4374l-.582 2a.4586.4586 0 01-.4395.3301H6.7324l1.7227-5.8223-1.9063.5801.42-1.3613 1.9101-.58 2.4219-8.1798a.4557.4557 0 01.4375-.334Z"
    />
  );
}

/** TRON has no open vector mark — TRX wordmark in TRON red. */
export function TronMark({ className = '' }: MarkProps) {
  return (
    <span className={`inline-flex items-center justify-center font-black text-[#FF0013] ${className}`} aria-label="TRON">
      TRX
    </span>
  );
}

export function RazorpayMark({ className = 'h-5 w-5' }: MarkProps) {
  return (
    <SimpleIcon
      className={className}
      title="Razorpay"
      fill="#0C2451"
      d="M22.436 0l-11.91 7.773-1.174 4.276 6.625-4.297L11.65 24h4.391l6.395-24zM14.26 10.098L3.389 17.166 1.564 24h9.008l3.688-13.902Z"
    />
  );
}

/** Official NPCI UPI logo (wide wordmark, green + orange). */
export function UpiMark({ className = 'h-4 w-auto' }: MarkProps) {
  return <img src={upiLogo} alt="UPI" className={className} loading="lazy" />;
}

/** Official BHIM logo (wide wordmark, green + orange). */
export function BhimMark({ className = 'h-4 w-auto' }: MarkProps) {
  return <img src={bhimLogo} alt="BHIM" className={className} loading="lazy" />;
}

/** White tile so brand colours read on the dark Wallet page. */
export function BrandTile({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg bg-white px-2 py-1.5 shadow-[0_1px_6px_rgba(0,0,0,0.35)] ${className}`}
    >
      {children}
    </span>
  );
}

/** The four UPI apps, each with its real mark in its brand colour. */
export function UpiAppsRow() {
  const apps = [
    { label: 'GPay', node: <span className="flex items-center gap-0.5"><GooglePayMark className="h-4 w-4" /><span className="text-[11px] font-bold text-slate-900">Pay</span></span> },
    { label: 'PhonePe', node: <PhonePeMark className="h-4 w-4" /> },
    { label: 'Paytm', node: <PaytmMark className="h-4 w-4" /> },
    { label: 'BHIM', node: <BhimMark className="h-3.5 w-auto" /> },
  ];
  return (
    <div className="grid grid-cols-4 gap-2">
      {apps.map((a) => (
        <div key={a.label} className="flex flex-col items-center gap-1.5">
          <BrandTile className="h-10 w-full">{a.node}</BrandTile>
          <span className="text-[10px] font-semibold text-white/60">{a.label}</span>
        </div>
      ))}
    </div>
  );
}

/** The crypto coins accepted via OxaPay, each with its real mark. */
export function CryptoCoinsRow() {
  const coins = [
    { label: 'USDT', node: <TetherMark className="h-4 w-4" /> },
    { label: 'BTC', node: <BitcoinMark className="h-4 w-4" /> },
    { label: 'ETH', node: <EthereumMark className="h-4 w-4" /> },
    { label: 'LTC', node: <LitecoinMark className="h-4 w-4" /> },
    { label: 'TRX', node: <TronMark className="text-[11px]" /> },
  ];
  return (
    <div className="grid grid-cols-5 gap-2">
      {coins.map((c) => (
        <div key={c.label} className="flex flex-col items-center gap-1.5">
          <BrandTile className="h-10 w-full">{c.node}</BrandTile>
          <span className="text-[10px] font-semibold text-white/60">{c.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Brand mark for a transaction's payment_method (DB values). */
export function PaymentMethodMark({ method, className = 'h-4 w-4' }: { method?: string | null; className?: string }) {
  const m = (method || '').toLowerCase();
  if (m.startsWith('zapupi') || m === 'upi') {
    return (
      <span className="inline-flex items-center rounded bg-white px-1.5 py-0.5">
        <UpiMark className="h-3 w-auto" />
      </span>
    );
  }
  if (m.startsWith('oxapay') || m.includes('usdt') || m.includes('bep20') || m.includes('trc20')) {
    return <TetherMark className={className} />;
  }
  if (m.includes('razorpay')) {
    return (
      <span className="inline-flex items-center rounded bg-white px-1 py-0.5">
        <RazorpayMark className="h-3.5 w-3.5" />
      </span>
    );
  }
  if (m.includes('btc') || m.includes('bitcoin')) return <BitcoinMark className={className} />;
  if (m.includes('eth')) return <EthereumMark className={className} />;
  return null;
}
