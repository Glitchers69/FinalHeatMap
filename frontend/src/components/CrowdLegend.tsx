import { motion } from 'framer-motion';
import { DensityConfig } from '@/types/crowd';

const DENSITY_LEVELS: DensityConfig[] = [
  { level: 'low', color: '#3b82f6', label: 'Low', threshold: 0.3 },
  { level: 'medium', color: '#eab308', label: 'Medium', threshold: 0.5 },
  { level: 'high', color: '#f97316', label: 'High', threshold: 0.7 },
  { level: 'critical', color: '#ef4444', label: 'Critical', threshold: 1.0 },
];

export const CrowdLegend: React.FC = () => {
  return (
    <motion.div
      className="glass-overlay p-4 min-w-[160px]"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay: 0.2 }}
    >
      <h3 className="text-sm font-semibold text-foreground mb-3">
        Crowd Density
      </h3>
      
      <div className="space-y-2">
        {DENSITY_LEVELS.map((level, index) => (
          <motion.div
            key={level.level}
            className="flex items-center gap-3 group"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2, delay: 0.3 + (index * 0.1) }}
          >
            <div
              className="w-3 h-3 rounded-full flex-shrink-0 transition-transform group-hover:scale-110"
              style={{ backgroundColor: level.color }}
            />
            <span className="text-xs text-muted-foreground font-medium">
              {level.label}
            </span>
            <span className="text-xs text-muted-foreground/70 ml-auto">
              {Math.round((level.threshold - (DENSITY_LEVELS[index - 1]?.threshold || 0)) * 100)}%
            </span>
          </motion.div>
        ))}
      </div>
      
      <div className="mt-3 pt-3 border-t border-border/30">
        <p className="text-xs text-muted-foreground">
          Real-time data
        </p>
      </div>
    </motion.div>
  );
};