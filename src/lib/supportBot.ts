// Rule-based support chatbot for 24/7 customer queries
// Returns an auto-response based on keyword matching, or a fallback that
// directs the user to email/phone support.

const BUSINESS_EMAIL = "randeep@getaguards.org";
const BUSINESS_PHONE = "+1 (647) 679-3595";

interface Rule {
  keywords: string[];
  response: string;
}

const FALLBACK = `I'm not sure I can answer that one directly. For personalized help, please reach our team:\n\n📞 Call: ${BUSINESS_PHONE}\n✉️ Email: ${BUSINESS_EMAIL}\n\nOur support team is available 24/7 and will get back to you shortly.`;

const RULES: Rule[] = [
  {
    keywords: ["911", "auto call", "auto-call", "emergency call", "disable 911", "enable 911", "turn off 911", "turn on 911"],
    response: `You can toggle the 911 Auto-Call for the Panic/SOS button anytime:\n\n1. Open **Settings** from the sidebar.\n2. Go to the **Appearance** tab.\n3. Scroll to **Emergency Call Preferences**.\n4. Use the **911 Auto-Call** switch to enable or disable it.\n\nWhen disabled, triggering the panic button will only notify your emergency contacts and smart siren — it will NOT auto-dial 911.`,
  },
  {
    keywords: ["panic", "sos", "emergency button"],
    response: `The Panic/SOS button triggers a 10-second countdown, then:\n• Alerts your emergency contacts (voice + SMS with your location)\n• Triggers your smart siren (if connected)\n• Auto-dials 911 (if enabled in Settings → Appearance → Emergency Call Preferences)\n\nYou can cancel anytime during the countdown.`,
  },
  {
    keywords: ["emergency contact", "add contact", "emergency number"],
    response: `You can add up to **3 emergency contacts**:\n\n1. Go to **Settings** → **Emergency Contacts**.\n2. Add the name, phone number, and relationship.\n3. They'll receive a voice call (via Amazon Polly) and SMS with a map snapshot when you trigger SOS.`,
  },
  {
    keywords: ["smart siren", "yolink", "siren", "smart device"],
    response: `To set up your Smart Siren (YoLink X3):\n\n1. Open **Settings** → **Smart Devices**.\n2. Follow the **6-step setup guide**.\n3. The siren will trigger automatically with the Panic button via IFTTT webhook.\n\nThis feature is available exclusively for Client accounts.`,
  },
  {
    keywords: ["book guard", "book a guard", "hire guard", "booking", "request guard"],
    response: `To book a guard:\n\n1. Tap **Browse Guards** from your dashboard.\n2. Filter by location, rating, or availability.\n3. Tap **Book** on a guard's profile.\n4. Set the date, time, and location.\n5. Multiple guards are notified — the first to accept gets the booking.\n6. Payment ($35/hr) is processed only after the guard accepts.`,
  },
  {
    keywords: ["payment", "pay", "billing", "invoice", "charge", "subscription"],
    response: `**Payment Info:**\n• Guards are $35/hour.\n• You're charged only after a guard accepts your booking.\n• View your full history under **Billing History**.\n• Manage your subscription tier under **Subscription**.\n• All payments are processed securely via Stripe.`,
  },
  {
    keywords: ["track", "gps", "location", "live tracking", "where is"],
    response: `**Live GPS Tracking:**\n• Open **Live Tracking** to see your assigned guard's real-time location.\n• Locations refresh every 30 seconds.\n• A marker turns amber if the guard's location is over 2 minutes stale.`,
  },
  {
    keywords: ["message", "chat with guard", "contact guard"],
    response: `To message your guard:\n\n1. Open **Messages** from your dashboard.\n2. Select an active booking conversation.\n3. Messages are delivered in real-time.\n\nYou can only chat with guards tied to your active or past bookings.`,
  },
  {
    keywords: ["password", "reset password", "forgot password", "change password"],
    response: `To reset your password:\n\n1. Log out and tap **Forgot Password** on the login screen.\n2. Enter your registered email — you'll receive a reset link.\n3. To change it while logged in, go to **Settings** → **Profile**.\n\nTip: All password fields have a 👁️ visibility toggle.`,
  },
  {
    keywords: ["profile", "edit profile", "change name", "change email", "update profile"],
    response: `**Profile Updates:**\n• Open **Settings** → **Profile**.\n• You get **1 free self-serve update** for your name or email.\n• Further changes require admin approval via webhook.\n• Avatar uploads are capped at 2MB.`,
  },
  {
    keywords: ["theme", "dark mode", "light mode", "appearance"],
    response: `To change your theme:\n\n1. Go to **Settings** → **Appearance**.\n2. Toggle between Light and Dark mode.\n3. Your preference is saved across sessions.`,
  },
  {
    keywords: ["notification", "push", "alerts"],
    response: `**Notifications:**\n• Manage push notifications under **Settings** → **Notifications**.\n• You'll receive alerts for booking updates, SOS events, incidents, and messages.\n• Make sure notifications are enabled in your device settings as well.`,
  },
  {
    keywords: ["register as guard", "become a guard", "guard signup", "guard registration"],
    response: `To register as a Guard:\n\n1. Sign up and select the **Guard** role.\n2. Complete the **9-step compliance form** (personal info, license, certifications, work eligibility, etc.).\n3. Submit for admin review.\n4. Once approved, you'll have access to the Guard portal.`,
  },
  {
    keywords: ["incident", "report incident"],
    response: `**Guards** can file incident reports from the Guard Portal:\n\n1. Open the **Incidents** page.\n2. Tap **New Incident Report**.\n3. Fill in details and attach photos if needed.\n4. Reports are sent to admins instantly.`,
  },
  {
    keywords: ["cancel booking", "cancel"],
    response: `To cancel a booking:\n\n1. Open **Service History** or your active booking card.\n2. Tap **Cancel Booking**.\n3. Cancellation policies may apply depending on timing — contact support for refund questions.`,
  },
  {
    keywords: ["hi", "hello", "hey", "good morning", "good evening", "good afternoon"],
    response: `Hi there! 👋 I'm the Get-A-Guards assistant. I can help you with:\n\n• Panic button & 911 auto-call settings\n• Emergency contacts & smart siren setup\n• Booking guards & payments\n• Live tracking & messaging\n• Profile, password & notifications\n\nWhat would you like help with?`,
  },
  {
    keywords: ["thank", "thanks"],
    response: `You're welcome! 😊 If you need anything else, just ask — or reach our team directly at ${BUSINESS_PHONE} / ${BUSINESS_EMAIL}.`,
  },
  {
    keywords: ["human", "agent", "real person", "talk to someone", "speak to someone"],
    response: `Sure — to reach a real person on our support team:\n\n📞 Call: ${BUSINESS_PHONE}\n✉️ Email: ${BUSINESS_EMAIL}\n\nWe're available 24/7 and respond quickly.`,
  },
  {
    keywords: ["feature", "what can", "what does", "how does the app"],
    response: `**Get-A-Guards** offers:\n\n• On-demand guard booking ($35/hr)\n• Real-time GPS tracking of your guard\n• Panic/SOS button with 911 auto-call, emergency contacts & smart siren\n• In-app messaging with your guard\n• Incident reporting (Guard side)\n• Subscription tiers for recurring needs\n• Secure payments via Stripe\n\nAsk me about any specific feature!`,
  },
];

export function getBotResponse(userMessage: string): string {
  const text = userMessage.toLowerCase().trim();
  if (!text) return FALLBACK;

  for (const rule of RULES) {
    if (rule.keywords.some((kw) => text.includes(kw.toLowerCase()))) {
      return rule.response;
    }
  }
  return FALLBACK;
}
