import { motion } from "framer-motion";
import { ReactNode } from "react";

interface SectionFlashCardProps {
  backgroundImage: string;
  alt: string;
  children: ReactNode;
}

export function SectionFlashCard({ backgroundImage, alt, children }: SectionFlashCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
      className="relative rounded-2xl overflow-hidden mt-10 min-h-[220px] sm:min-h-[200px]"
    >
      <img
        src={backgroundImage}
        alt={alt}
        className="absolute inset-0 w-full h-full object-cover"
        loading="lazy"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/80 to-background/50" />
      <div className="relative z-10 p-6 sm:p-8 flex items-center h-full">
        {children}
      </div>
    </motion.div>
  );
}
