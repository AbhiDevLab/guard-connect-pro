import { motion } from "framer-motion";
import { 
  Shield, MapPin, Bell, Clock, Camera, MessageSquare,
  Zap, Lock, UserCheck, Eye, Route, Siren, FileText
} from "lucide-react";
import { SectionFlashCard } from "@/components/landing/SectionFlashCard";
import guardsFeatureBg from "@/assets/guards-feature-bg.jpg";
import trackingFeatureBg from "@/assets/tracking-feature-bg.jpg";
import alertsFeatureBg from "@/assets/alerts-feature-bg.jpg";

interface FeatureDetail {
  icon: React.ElementType;
  title: string;
  description: string;
}

function FeatureSection({
  id, badge, badgeColor, title, titleHighlight, subtitle,
  features, accentColor, flashCard,
}: {
  id: string; badge: string; badgeColor: string;
  title: string; titleHighlight: string; subtitle: string;
  features: FeatureDetail[]; accentColor: string;
  flashCard?: { image: string; alt: string; headline: string; text: string };
}) {
  return (
    <section id={id} className="py-20 px-4 relative">
      <div className="container max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <span className={`inline-block px-4 py-1 rounded-full ${badgeColor} text-sm font-medium mb-4`}>
            {badge}
          </span>
          <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-4">
            {title} <span className="gradient-text">{titleHighlight}</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            {subtitle}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              className="glass-card p-6 group cursor-pointer"
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-all ${accentColor}`}>
                <feature.icon className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">{feature.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </div>

        {flashCard && (
          <SectionFlashCard backgroundImage={flashCard.image} alt={flashCard.alt}>
            <div className="max-w-lg">
              <h3 className="text-xl sm:text-2xl font-bold text-foreground mb-2">{flashCard.headline}</h3>
              <p className="text-sm sm:text-base text-muted-foreground">{flashCard.text}</p>
            </div>
          </SectionFlashCard>
        )}
      </div>
    </section>
  );
}

const guardsFeatures: FeatureDetail[] = [
  { icon: Lock, title: "Verified & Certified", description: "Every guard undergoes thorough background checks, professional training verification, and security license validation before joining our platform." },
  { icon: UserCheck, title: "Instant Matching", description: "Our smart system matches you with the best available guard based on your location, service type, and specific security requirements." },
  { icon: Clock, title: "24/7 Availability", description: "Book guards anytime — day or night, weekdays or weekends. Our extensive network ensures a professional is always ready to serve you." },
  { icon: Shield, title: "Full Coverage", description: "From corporate events and residential properties to personal protection and commercial sites, we cover all types of security needs." },
  { icon: Eye, title: "Guard Profiles & Reviews", description: "Browse detailed guard profiles with ratings, certifications, experience, and reviews from other clients to make informed decisions." },
  { icon: FileText, title: "Incident Reporting", description: "Guards submit detailed incident reports with photos and timestamps, keeping you fully informed about any security events." },
];

const trackingFeatures: FeatureDetail[] = [
  { icon: MapPin, title: "Live GPS Tracking", description: "Monitor your guard's real-time location on an interactive map. See exactly where they are and where they've been during their shift." },
  { icon: Route, title: "Patrol Route Monitoring", description: "View predefined patrol routes and track guard movement along checkpoints. Ensure complete coverage of your property." },
  { icon: Camera, title: "Photo & Video Evidence", description: "Guards capture and upload visual evidence during patrols. Review photos and videos of checkpoints, incidents, and site conditions." },
];

const alertsFeatures: FeatureDetail[] = [
  { icon: Bell, title: "Push Notifications", description: "Get instant push notifications for guard arrivals, shift check-ins, incidents, and important security updates directly on your phone." },
  { icon: Zap, title: "SOS Emergency Button", description: "One-tap emergency alerts instantly notify authorities, your emergency contacts, and the command center. Help arrives fast when you need it most." },
  { icon: Siren, title: "Smart Device Integration", description: "Connect your smart sirens, cameras, and lights. Trigger them remotely or automatically during SOS events for maximum security response." },
  { icon: MessageSquare, title: "In-App Communication", description: "Chat directly with your assigned guard through secure in-app messaging. Coordinate details, share instructions, and stay connected." },
];

export function Features() {
  return (
    <div>
      <div className="h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
      <FeatureSection
        id="guards"
        badge="Professional Guards"
        badgeColor="bg-primary/10 text-primary"
        title="Verified Security"
        titleHighlight="Professionals"
        subtitle="Every guard on our platform is background-checked, licensed, and professionally trained. Browse, book, and trust your safety to the best."
        features={guardsFeatures}
        accentColor="bg-primary/10 text-primary group-hover:bg-primary/20"
        flashCard={{
          image: guardsFeatureBg,
          alt: "Professional security guard in modern corporate lobby",
          headline: "Trusted by 500+ Businesses",
          text: "Our vetted security professionals protect corporate offices, retail stores, events, and residential properties across the country with industry-leading standards.",
        }}
      />

      <div className="h-px bg-gradient-to-r from-transparent via-success/20 to-transparent" />
      <FeatureSection
        id="tracking"
        badge="Live Tracking"
        badgeColor="bg-success/10 text-success"
        title="Real-Time"
        titleHighlight="Location Tracking"
        subtitle="Know exactly where your guard is at all times. Live GPS, patrol routes, and visual check-in reports give you total visibility."
        features={trackingFeatures}
        accentColor="bg-success/10 text-success group-hover:bg-success/20"
        flashCard={{
          image: trackingFeatureBg,
          alt: "Security operations control room with tracking monitors",
          headline: "Command Center Grade Visibility",
          text: "The same GPS tracking technology used by professional security operations centers — now available to every client through our platform.",
        }}
      />

      <div className="h-px bg-gradient-to-r from-transparent via-accent/20 to-transparent" />
      <FeatureSection
        id="alerts"
        badge="Alerts & Communication"
        badgeColor="bg-accent/10 text-accent"
        title="Stay Informed with"
        titleHighlight="Instant Alerts"
        subtitle="From real-time notifications to SOS emergency triggers and smart device integration — never miss a critical security update."
        features={alertsFeatures}
        accentColor="bg-accent/10 text-accent group-hover:bg-accent/20"
        flashCard={{
          image: alertsFeatureBg,
          alt: "Emergency alert notifications on smartphone with alarm lights",
          headline: "Average Response Time: Under 60 Seconds",
          text: "When every second counts, our SOS system instantly alerts your guard, emergency contacts, and local authorities simultaneously.",
        }}
      />
    </div>
  );
}
