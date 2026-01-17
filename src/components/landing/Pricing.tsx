import { motion } from "framer-motion";
import { Check, Crown, Star, Zap, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";

const plans = [
  {
    key: "basic",
    name: "Basic",
    price: 99,
    discount: 5,
    icon: Star,
    popular: false,
    features: [
      "Priority booking",
      "5% discount on all bookings",
      "Email support",
      "Basic analytics"
    ]
  },
  {
    key: "professional",
    name: "Professional",
    price: 199,
    discount: 10,
    icon: Zap,
    popular: true,
    features: [
      "Priority booking",
      "10% discount on all bookings",
      "Dedicated support",
      "Advanced analytics",
      "Custom reports"
    ]
  },
  {
    key: "enterprise",
    name: "Enterprise",
    price: 499,
    discount: 15,
    icon: Crown,
    popular: false,
    features: [
      "Priority booking",
      "15% discount on all bookings",
      "Dedicated account manager",
      "Custom solutions",
      "API access",
      "24/7 priority support"
    ]
  }
];

export function Pricing() {
  return (
    <section id="pricing" className="py-24 px-4 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-secondary/20 to-background" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl" />
      
      <div className="container max-w-6xl mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <Badge variant="outline" className="mb-4 px-4 py-1.5 border-primary/30 text-primary">
            Pricing
          </Badge>
          <h2 className="text-3xl md:text-5xl font-bold mb-4">
            Choose Your <span className="gradient-text">Security Plan</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            All plans include priority booking and exclusive discounts on every guard booking
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
          {plans.map((plan, index) => {
            const Icon = plan.icon;
            
            return (
              <motion.div
                key={plan.key}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.15 }}
                className="relative"
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10">
                    <Badge className="bg-gradient-to-r from-primary to-accent text-primary-foreground px-4 py-1">
                      Most Popular
                    </Badge>
                  </div>
                )}
                
                <Card className={`h-full flex flex-col transition-all duration-300 hover:scale-[1.02] ${
                  plan.popular 
                    ? "border-primary/50 bg-gradient-to-b from-primary/10 to-transparent shadow-lg shadow-primary/10" 
                    : "glass-card hover:border-primary/30"
                }`}>
                  <CardHeader className="text-center pb-4 pt-8">
                    <div className={`mx-auto mb-4 p-4 rounded-2xl ${
                      plan.popular 
                        ? "bg-primary/20 text-primary" 
                        : "bg-secondary text-foreground"
                    }`}>
                      <Icon className="h-7 w-7" />
                    </div>
                    <CardTitle className="text-2xl font-bold">{plan.name}</CardTitle>
                    <CardDescription className="mt-2">
                      <span className="text-4xl font-bold text-foreground">${plan.price}</span>
                      <span className="text-muted-foreground">/month</span>
                    </CardDescription>
                  </CardHeader>
                  
                  <CardContent className="flex-1 px-6">
                    <div className={`mb-6 p-3 rounded-xl text-center font-semibold ${
                      plan.popular 
                        ? "bg-primary/20 text-primary" 
                        : "bg-accent/10 text-accent-foreground"
                    }`}>
                      {plan.discount}% off all bookings
                    </div>
                    
                    <ul className="space-y-3">
                      {plan.features.map((feature, i) => (
                        <li key={i} className="flex items-start gap-3">
                          <div className={`mt-0.5 p-1 rounded-full ${
                            plan.popular ? "bg-primary/20" : "bg-secondary"
                          }`}>
                            <Check className={`h-3.5 w-3.5 ${
                              plan.popular ? "text-primary" : "text-foreground"
                            }`} />
                          </div>
                          <span className="text-sm text-muted-foreground">{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                  
                  <CardFooter className="px-6 pb-8">
                    <Link to="/auth" className="w-full">
                      <Button 
                        className="w-full group"
                        variant={plan.popular ? "hero" : "outline"}
                        size="lg"
                      >
                        Get Started
                        <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                      </Button>
                    </Link>
                  </CardFooter>
                </Card>
              </motion.div>
            );
          })}
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5 }}
          className="text-center text-sm text-muted-foreground mt-12 max-w-2xl mx-auto"
        >
          All plans are billed monthly. Cancel or change your plan at any time.
          Discounts are automatically applied to all your bookings.
        </motion.p>
      </div>
    </section>
  );
}