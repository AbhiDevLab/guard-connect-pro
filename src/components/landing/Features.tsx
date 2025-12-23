import { motion } from "framer-motion";
import { 
  Shield, 
  MapPin, 
  Bell, 
  Clock, 
  Camera, 
  MessageSquare,
  Zap,
  Lock
} from "lucide-react";

const features = [
  {
    icon: Clock,
    title: "24/7 Availability",
    description: "Book guards anytime, day or night. Our network of professionals is always ready to serve.",
    color: "primary"
  },
  {
    icon: MapPin,
    title: "Live GPS Tracking",
    description: "Track your guard's real-time location and patrol routes on an interactive map.",
    color: "success"
  },
  {
    icon: Bell,
    title: "Instant Alerts",
    description: "Receive push notifications for incidents, check-ins, and important updates.",
    color: "accent"
  },
  {
    icon: Camera,
    title: "Photo & Video Reports",
    description: "Guards can capture and submit visual evidence directly through the app.",
    color: "primary"
  },
  {
    icon: MessageSquare,
    title: "In-App Chat",
    description: "Communicate directly with your assigned guard through secure messaging.",
    color: "success"
  },
  {
    icon: Zap,
    title: "SOS Emergency",
    description: "One-tap emergency alerts instantly notify authorities and command center.",
    color: "destructive"
  },
  {
    icon: Lock,
    title: "Verified Guards",
    description: "All guards are background-checked, trained, and professionally certified.",
    color: "primary"
  },
  {
    icon: Shield,
    title: "Full Coverage",
    description: "From events to residential, we provide guards for all security needs.",
    color: "accent"
  }
];

export function Features() {
  return (
    <section id="features" className="py-24 px-4 relative">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary/5 to-transparent" />

      <div className="container max-w-6xl mx-auto relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="inline-block px-4 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
            Features
          </span>
          <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-4">
            Everything You Need for <span className="gradient-text">Complete Security</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Powerful tools for clients, guards, and administrators to ensure seamless security operations.
          </p>
        </motion.div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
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
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-all
                ${feature.color === 'primary' ? 'bg-primary/10 text-primary group-hover:bg-primary/20' : ''}
                ${feature.color === 'success' ? 'bg-success/10 text-success group-hover:bg-success/20' : ''}
                ${feature.color === 'accent' ? 'bg-accent/10 text-accent group-hover:bg-accent/20' : ''}
                ${feature.color === 'destructive' ? 'bg-destructive/10 text-destructive group-hover:bg-destructive/20' : ''}
              `}>
                <feature.icon className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">{feature.title}</h3>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}