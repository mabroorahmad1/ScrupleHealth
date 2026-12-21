import {
  CapabilitiesSection,
  FaqSection,
  HeroSection,
  LandingFooter,
  LandingHeader,
  MobileAppSection,
  ReliabilitySecuritySection,
  ScrollToTopButton,
  WorkflowSection,
} from "@/features/landing";

export function LandingPage() {
  return (
    <div className="min-h-dvh bg-ground text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[var(--z-toast)] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-on-accent"
      >
        Skip to content
      </a>

      <LandingHeader />

      <main id="main-content" className="relative z-0">
        <HeroSection />
        <CapabilitiesSection />
        <MobileAppSection />
        <ReliabilitySecuritySection />
        <WorkflowSection />
        <FaqSection />
      </main>

      <LandingFooter />
      <ScrollToTopButton />
    </div>
  );
}
