/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { AboutSection } from './components/AboutSection';
import { ReadingSampleSection } from './components/ReadingSampleSection';
import { GiftCardSection } from './components/GiftCardSection';
import { RedeemGiftCardSection } from './components/RedeemGiftCardSection';
import { CheckoutSection } from './components/CheckoutSection';
import { Footer } from './components/Footer';

export default function App() {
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
