import { motion } from 'framer-motion';
import { Activity } from 'lucide-react';

export const AppTitle: React.FC = () => {
  return (
    <motion.div
      className="glass-overlay px-4 py-3 flex items-center gap-3"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
    >
      <motion.div
        className="p-1.5 rounded-lg bg-gradient-to-br from-primary/20 to-primary-glow/20"
        whileHover={{ scale: 1.05 }}
        transition={{ duration: 0.2 }}
      >
        <Activity className="h-5 w-5 text-primary" />
      </motion.div>
      
      <div>
        <h1 className="text-lg font-bold text-foreground tracking-tight">
          CrowdFlow
        </h1>
        <p className="text-xs text-muted-foreground leading-none">
          Live Density
        </p>
      </div>
    </motion.div>
  );
};