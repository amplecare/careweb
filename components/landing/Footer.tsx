import Link from 'next/link';

const cols = [
  {
    title: 'Product',
    links: [
      { label: 'Features', href: '#features' },
      { label: 'AI capabilities', href: '#ai' },
      { label: 'Pricing', href: '#pricing' },
      { label: 'Carer app', href: '#' },
      { label: 'Family portal', href: '#' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '#' },
      { label: 'Blog', href: '#' },
      { label: 'Careers', href: '#' },
      { label: 'Contact', href: '#' },
    ],
  },
  {
    title: 'Compliance',
    links: [
      { label: 'CQC ready', href: '#' },
      { label: 'GDPR & data', href: '#' },
      { label: 'Security', href: '#' },
      { label: 'Accessibility', href: '#' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Help centre', href: '#' },
      { label: 'Onboarding', href: '#' },
      { label: 'API docs', href: '#' },
      { label: 'System status', href: '#' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="bg-bg border-t border-line">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="py-16 grid sm:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-12">

          {/* Brand col */}
          <div className="lg:col-span-1">
            <Link href="/" className="flex items-center gap-2.5 mb-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-gradient-to-br from-emerald-400 to-emerald-600 text-bg font-extrabold text-xs tracking-tight">CM</span>
              <span className="text-[17px] font-semibold text-fg tracking-tight">CareMango</span>
            </Link>
            <p className="text-sm text-fg-muted leading-relaxed">
              The all-in-one care management platform for UK care agencies.
            </p>
            <p className="mt-5 text-[11px] font-mono uppercase tracking-wider text-fg-dim">
              [ Made in London ]
            </p>
          </div>

          {cols.map(({ title, links }) => (
            <div key={title}>
              <h4 className="text-[11px] font-mono uppercase tracking-widest text-fg-dim mb-4">{title}</h4>
              <ul className="space-y-2.5">
                {links.map(({ label, href }) => (
                  <li key={label}>
                    <a href={href} className="text-sm text-fg-muted hover:text-fg transition-colors">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-line py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-fg-dim">
            © {new Date().getFullYear()} CareMango Ltd. Registered in England &amp; Wales.
          </p>
          <div className="flex items-center gap-5">
            <Link href="#" className="text-xs text-fg-dim hover:text-fg transition-colors">Privacy</Link>
            <Link href="#" className="text-xs text-fg-dim hover:text-fg transition-colors">Terms</Link>
            <Link href="#" className="text-xs text-fg-dim hover:text-fg transition-colors">Cookies</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
