import { Navbar } from '@/components/landing/Navbar';
import { Hero } from '@/components/landing/Hero';
import { Stats } from '@/components/landing/Stats';
import { Features } from '@/components/landing/Features';
import { AISection } from '@/components/landing/AISection';
import { Pricing } from '@/components/landing/Pricing';
// import { Testimonials } from '@/components/landing/Testimonials';
import { CTASection } from '@/components/landing/CTASection';
import { Footer } from '@/components/landing/Footer';

export default function HomePage() {
  return (
    // `scheme-dark` keeps native controls + scrollbars dark on this surface;
    // the rest of the app is light. `bg-cream` used to sit here, but no such
    // colour was ever defined — every child uses the dark `text-fg` palette,
    // so the intent is `bg-bg`.
    <main className="min-h-screen bg-bg font-sans scheme-dark">
      <Navbar />
      <Hero />
      <Stats />
      <Features />
      <AISection />
      <Pricing />
      {/*
        Testimonials are held back from the live site: the three reviews in
        Testimonials.tsx are invented, attributed to named individuals, and
        include a "CQC rated us Outstanding" claim that never happened.
        Re-enable once real, permissioned customer quotes exist.
      */}
      <CTASection />
      <Footer />
    </main>
  );
}
