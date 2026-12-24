/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { AboutSection } from './components/AboutSection';
import { ReadingSampleSection } from './components/ReadingSampleSection';
import { GiftCardSection } from './components/GiftCardSection';
import { RedeemGiftCardSection } from './components/RedeemGiftCardSection';
import { CheckoutSection } from './components/CheckoutSection';
import { Footer } from './components/Footer';
import { CourtesyGiftCardPage } from './components/CourtesyGiftCardPage';
import { isCourtesyHash } from './utils/courtesyGiftCard';

export default function App() {
  const [isCourtesyMode, setIsCourtesyMode] = useState<boolean>(() =>
    typeof window !== 'undefined' ? isCourtesyHash(window.location.hash) : false
  );

  useEffect(() => {
    const handleHashChange = () => {
      setIsCourtesyMode(isCourtesyHash(window.location.hash));
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleExitCourtesy = () => {
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', window.location.pathname || '/');
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setIsCourtesyMode(false);
  };

  if (isCourtesyMode) {
    return <CourtesyGiftCardPage onExit={handleExitCourtesy} />;
  }

  const scrollToCheckout = () => {
    const target = document.getElementById('comprar');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6F3] text-[#2B2B2B] selection:bg-[#DE6429]/20">
      <Header onScrollToCheckout={scrollToCheckout} />
      <main>
        <HeroSection onScrollToCheckout={scrollToCheckout} />
        <AboutSection />
        <ReadingSampleSection />
        <GiftCardSection />
        <RedeemGiftCardSection />
        <CheckoutSection />
      </main>
      <Footer />
    </div>
  );
}
