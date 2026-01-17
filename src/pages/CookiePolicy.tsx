import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";

const CookiePolicy = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 pt-24 pb-16 px-4">
        <div className="container max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-8">Cookie Policy</h1>
          <div className="prose prose-lg dark:prose-invert max-w-none space-y-6">
            <p className="text-muted-foreground">Last updated: January 17, 2026</p>
            
            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">What Are Cookies</h2>
              <p>Cookies are small text files that are placed on your device when you visit our website. They help us provide you with a better experience and allow certain features to work.</p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">How We Use Cookies</h2>
              <p>We use cookies for the following purposes:</p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Essential Cookies:</strong> Required for the website to function properly, including authentication and security.</li>
                <li><strong>Preference Cookies:</strong> Remember your settings and preferences (e.g., theme, language).</li>
                <li><strong>Analytics Cookies:</strong> Help us understand how visitors interact with our website.</li>
                <li><strong>Marketing Cookies:</strong> Used to deliver relevant advertisements.</li>
              </ul>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">Types of Cookies We Use</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full border border-border">
                  <thead>
                    <tr className="bg-muted">
                      <th className="px-4 py-2 text-left">Cookie Type</th>
                      <th className="px-4 py-2 text-left">Purpose</th>
                      <th className="px-4 py-2 text-left">Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-border">
                      <td className="px-4 py-2">Session</td>
                      <td className="px-4 py-2">Authentication</td>
                      <td className="px-4 py-2">Session</td>
                    </tr>
                    <tr className="border-t border-border">
                      <td className="px-4 py-2">Theme</td>
                      <td className="px-4 py-2">User preference</td>
                      <td className="px-4 py-2">1 year</td>
                    </tr>
                    <tr className="border-t border-border">
                      <td className="px-4 py-2">Analytics</td>
                      <td className="px-4 py-2">Usage tracking</td>
                      <td className="px-4 py-2">2 years</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">Managing Cookies</h2>
              <p>You can control and manage cookies through your browser settings. Please note that removing or blocking cookies may impact your user experience.</p>
            </section>

            <section className="space-y-4">
              <h2 className="text-2xl font-semibold">Contact Us</h2>
              <p>If you have questions about our use of cookies, please contact us at privacy@getaguards.com</p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CookiePolicy;
