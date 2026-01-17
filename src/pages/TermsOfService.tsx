import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";

const TermsOfService = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 pt-24 pb-16 px-4">
        <div className="container max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-8">Terms of Service</h1>
          <div className="prose prose-lg dark:prose-invert max-w-none space-y-6">
            <p className="text-muted-foreground">Last updated: January 17, 2026</p>
            
            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">1. Acceptance of Terms</h2>
              <p>By accessing or using GetAGuards services, you agree to be bound by these Terms of Service and all applicable laws and regulations.</p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">2. Service Description</h2>
              <p>GetAGuards provides an on-demand security guard booking platform that connects clients with verified security professionals. Our services include:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Event security</li>
                <li>Residential protection</li>
                <li>Commercial security</li>
                <li>Personal protection services</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">3. User Responsibilities</h2>
              <p>As a user of our platform, you agree to:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Provide accurate and complete information</li>
                <li>Maintain the security of your account credentials</li>
                <li>Use services only for lawful purposes</li>
                <li>Treat security personnel with respect</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">4. Booking and Cancellation</h2>
              <p>Bookings are subject to guard availability. Cancellations must be made at least 24 hours in advance to receive a full refund. Late cancellations may incur a fee.</p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">5. Payment Terms</h2>
              <p>All payments are processed securely through our platform. Rates are displayed at the time of booking and include all applicable fees.</p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">6. Limitation of Liability</h2>
              <p>GetAGuards acts as a platform connecting clients with security professionals. While we verify all guards, we are not liable for any incidents that occur during service delivery.</p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">7. Contact</h2>
              <p>For questions about these terms, contact us at legal@getaguards.com</p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default TermsOfService;
