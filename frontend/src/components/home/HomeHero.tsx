import Link from 'next/link';
import { ArrowRight, Cable, Camera, CheckCircle2, FileText, Network, Radio, Router, ShoppingBag, Wifi, Wrench } from 'lucide-react';

const heroTiles = [
  { title: 'Networking & Wi-Fi', text: 'Routers, switches, access points', href: '/products/category/networking', Icon: Wifi },
  { title: 'CCTV & Security', text: 'Cameras, NVRs and recording', href: '/products/category/cctv-security', Icon: Camera },
  { title: 'Cabling & Racks', text: 'Cat6, patch panels, cabinets', href: '/services/structured-cabling', Icon: Cable },
  { title: 'Installation', text: 'On-site setup in Cape Town', href: '/services', Icon: Wrench },
];

/**
 * Homepage hero in the BretuneTech navy/orange style: the page's single H1
 * and the three primary actions (shop, book an installation, request a quote).
 */
export function HomeHero() {
  return (
    <section className="px-3 pt-3 sm:px-6 lg:px-8 md:pt-5">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-2xl bg-gradient-to-br from-[#06264d] via-[#0a3466] to-[#003d7a]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-orange-500/10 blur-3xl"
        />
        <div className="relative grid items-center gap-6 p-5 sm:p-8 lg:grid-cols-[1.15fr_1fr] lg:p-10">
          <div>
            <span className="inline-block rounded-full bg-orange-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-orange-300 ring-1 ring-orange-400/30">
              Enterprise technology. Reliable connectivity.
            </span>
            <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl lg:text-[2.4rem]">
              Networking, Wi-Fi &amp; CCTV Solutions <span className="text-orange-400">in Cape Town</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-blue-50/90 sm:text-base">
              Professional network installations, reliable Wi-Fi solutions and quality networking equipment delivered
              across South Africa.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Link
                href="/products"
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-400"
              >
                <ShoppingBag className="h-4 w-4" /> Shop Products
              </Link>
              <Link
                href="/services/book"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/40 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                <Wrench className="h-4 w-4" /> Book an Installation
              </Link>
              <Link
                href="/quote"
                className="inline-flex items-center gap-1 px-2 py-2.5 text-sm font-semibold text-orange-300 hover:text-orange-200 hover:underline"
              >
                <FileText className="h-4 w-4" /> Request a Quote
              </Link>
            </div>
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-blue-50/90 sm:text-sm">
              {['Nationwide delivery', 'On-site installation in Cape Town', 'Local support'].map((item) => (
                <li key={item} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" /> {item}
                </li>
              ))}
            </ul>
          </div>

          <ul className="hidden gap-3 sm:grid sm:grid-cols-2">
            {heroTiles.map(({ title, text, href, Icon }) => (
              <li key={title}>
                <Link
                  href={href}
                  className="flex h-full items-center gap-3 rounded-xl border border-white/15 bg-white/5 p-4 backdrop-blur-sm transition hover:bg-white/10"
                >
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[#003d7a]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-white">{title}</span>
                    <span className="block text-xs text-blue-100/80">{text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

const categoryTiles = [
  { label: 'Routers', href: '/products?search=router', Icon: Router },
  { label: 'Wi-Fi & Mesh', href: '/products/category/wifi', Icon: Wifi },
  { label: 'Switches', href: '/products/category/network-switches', Icon: Network },
  { label: 'CCTV', href: '/products/category/cctv-security', Icon: Camera },
  { label: 'Wireless ISP', href: '/products/category/wireless-solutions', Icon: Radio },
  { label: 'Cabling & Racks', href: '/products?search=cat6', Icon: Cable },
];

export function HomeCategoryGrid() {
  return (
    <section className="px-3 pt-5 sm:px-6 lg:px-8" aria-labelledby="home-shop-by-category">
      <div className="mx-auto max-w-7xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="home-shop-by-category" className="text-lg font-bold text-gray-900 sm:text-xl">
            Shop by Category
          </h2>
          <Link href="/products" className="text-sm font-semibold text-[#003d7a] hover:underline">
            All products
          </Link>
        </div>
        <ul className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:grid-cols-6">
          {categoryTiles.map(({ label, href, Icon }) => (
            <li key={label}>
              <Link
                href={href}
                className="flex h-full flex-col items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-2 py-4 text-center transition hover:border-[#003d7a]/40 hover:shadow-sm"
              >
                <Icon className="h-6 w-6 text-[#003d7a]" aria-hidden="true" />
                <span className="text-xs font-semibold text-gray-800 sm:text-sm">{label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const services = [
  {
    title: 'Home & Business Wi-Fi',
    text: 'Access points and mesh placed for full coverage, tested room by room.',
    href: '/services/wifi-installations',
    Icon: Wifi,
  },
  {
    title: 'Network Cabling',
    text: 'Cat6 data points, patch panels and cabinets, tested and labelled.',
    href: '/services/structured-cabling',
    Icon: Cable,
  },
  {
    title: 'CCTV Installation',
    text: 'IP cameras, NVR recording and phone viewing for homes and businesses.',
    href: '/services/cctv-setup',
    Icon: Camera,
  },
  {
    title: 'Point-to-Point Wireless',
    text: 'Wireless links to outbuildings and neighbouring premises where cable cannot run.',
    href: '/services/point-to-point-wireless',
    Icon: Radio,
  },
];

export function HomeInstallationServices() {
  return (
    <section className="px-3 py-8 sm:px-6 lg:px-8" aria-labelledby="home-installation-services">
      <div className="mx-auto max-w-7xl">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="home-installation-services" className="text-lg font-bold text-gray-900 sm:text-xl">
              Professional Installation Services
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              On-site in Cape Town and the Southern Peninsula. Products delivered nationwide.
            </p>
          </div>
          <Link href="/services" className="text-sm font-semibold text-[#003d7a] hover:underline">
            All services
          </Link>
        </div>
        <ul className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          {services.map(({ title, text, href, Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="group flex h-full flex-col rounded-2xl bg-gradient-to-br from-[#003d7a] to-[#0056b3] p-4 sm:p-5 text-white transition hover:shadow-lg"
              >
                <span className="mb-3 inline-flex h-9 w-9 sm:mb-4 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-white/15">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-sm font-bold sm:text-base">{title}</span>
                <span className="mt-1 flex-1 text-xs text-blue-100 sm:text-sm">{text}</span>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold">
                  Learn more <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
