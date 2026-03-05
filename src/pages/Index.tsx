import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
import { Features } from "@/components/landing/Features";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { FlashCard } from "@/components/landing/FlashCard";
import { Pricing } from "@/components/landing/Pricing";
import { RoleSelector } from "@/components/landing/RoleSelector";
import { ContactSection } from "@/components/landing/ContactSection";
import { Footer } from "@/components/landing/Footer";

const Index = () => {
  return (
    <div className="min-h-screen">
      <Navbar />
      <Hero />
      <Features />
      <HowItWorks />
      <FlashCard />
      <Pricing />
      <RoleSelector />
      <ContactSection />
      <Footer />
    </div>
  );
};

export default Index;
