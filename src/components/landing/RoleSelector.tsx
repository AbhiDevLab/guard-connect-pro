import { motion } from "framer-motion";
import { Shield, User, Settings } from "lucide-react";
import { Link } from "react-router-dom";

const roles = [
  {
    id: "client",
    icon: User,
    title: "I'm a Client",
    description: "Book guards, track services, and manage your security needs",
    path: "/client",
    color: "primary"
  },
  {
    id: "guard",
    icon: Shield,
    title: "I'm a Guard",
    description: "Check in to shifts, report incidents, and manage your assignments",
    path: "/guard",
    color: "success"
  },
  {
    id: "admin",
    icon: Settings,
    title: "I'm an Admin",
    description: "Manage guards, clients, and oversee all security operations",
    path: "/admin",
    color: "accent"
  }
];

export function RoleSelector() {
  return (
    <section className="py-24 px-4 relative">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-t from-primary/5 to-transparent" />

      <div className="container max-w-4xl mx-auto relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Choose Your Role
          </h2>
          <p className="text-muted-foreground">
            Select how you'll be using GetAGuards today
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {roles.map((role, index) => (
            <motion.div
              key={role.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
            >
              <Link to={role.path}>
                <div className="glass-card-elevated p-8 text-center group cursor-pointer hover:scale-[1.02] transition-all duration-300">
                  <div className={`w-20 h-20 mx-auto rounded-2xl flex items-center justify-center mb-6 transition-all
                    ${role.color === 'primary' ? 'bg-primary/10 text-primary group-hover:bg-primary/20' : ''}
                    ${role.color === 'success' ? 'bg-success/10 text-success group-hover:bg-success/20' : ''}
                    ${role.color === 'accent' ? 'bg-accent/10 text-accent group-hover:bg-accent/20' : ''}
                  `}>
                    <role.icon className="w-10 h-10" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">{role.title}</h3>
                  <p className="text-sm text-muted-foreground">{role.description}</p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}