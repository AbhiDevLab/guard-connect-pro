import { motion } from "framer-motion";
import { Zap, Shield, Eye, Rocket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import droneImage from "@/assets/drone-integration.jpg";

const upcomingItems = [
  {
    icon: Eye,
    title: "AI-Powered Drone Surveillance",
    description: "Autonomous drones with real-time threat detection and aerial patrol capabilities.",
  },
  {
    icon: Shield,
    title: "Biometric Guard Verification",
    description: "Facial recognition check-ins for enhanced security accountability.",
  },
  {
    icon: Zap,
    title: "Instant Response Network",
    description: "Sub-60-second guard dispatch with predictive positioning algorithms.",
  },
];

export function FlashCard() {
  return (
    <section className="py-16 sm:py-24 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="relative rounded-3xl overflow-hidden min-h-[500px] sm:min-h-0"
        >
          {/* Background Image - object-position adjusted for mobile */}
          <img
            src={droneImage}
            alt="Security drone flying over city skyline at dusk"
            className="absolute inset-0 w-full h-full object-cover object-center sm:object-center"
            loading="lazy"
          />

          {/* Overlay - stronger gradient on mobile for readability, lighter on desktop to show more image */}
          <div className="absolute inset-0 bg-gradient-to-b sm:bg-gradient-to-r from-background/90 via-background/75 to-background/40 sm:from-background/95 sm:via-background/85 sm:to-background/60" />

          {/* Content */}
          <div className="relative z-10 p-6 sm:p-12 lg:p-16">
            <div className="max-w-2xl">
              <Badge className="mb-4 bg-primary/20 text-primary border-primary/30 hover:bg-primary/30">
                <Rocket className="w-3 h-3 mr-1" />
                Coming Soon
              </Badge>

              <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-3">
                The Future of Security
              </h2>
              <p className="text-muted-foreground text-base sm:text-lg mb-8">
                We're building the next generation of private security technology. Here's what's on the horizon.
              </p>

              <div className="space-y-4 sm:space-y-5">
                {upcomingItems.map((item, i) => (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.2 + i * 0.15, duration: 0.5 }}
                    className="flex items-start gap-4 bg-card/40 backdrop-blur-md rounded-xl p-4 border border-border/40"
                  >
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <item.icon className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground text-sm">
                        {item.title}
                      </h3>
                      <p className="text-muted-foreground text-sm mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
