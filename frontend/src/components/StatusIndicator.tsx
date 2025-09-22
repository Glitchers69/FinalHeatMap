import { motion } from 'framer-motion';

interface StatusIndicatorProps {
  isLive?: boolean;
  lastUpdated?: Date | null;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({ 
  isLive = true, 
  lastUpdated 
}) => {
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <motion.div
      className="glass-overlay px-4 py-2 min-w-[100px] text-center"
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
    >
      <div className="flex items-center justify-center gap-2">
        <div 
          className={`w-2 h-2 rounded-full ${
            isLive 
              ? 'bg-green-500 animate-pulse' 
              : 'bg-yellow-500'
          }`}
        />
        <span className="text-sm font-medium text-foreground">
          {isLive ? 'Live' : 'Offline'}
        </span>
      </div>
      
      {lastUpdated && (
        <motion.p 
          className="text-xs text-muted-foreground mt-1"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2, delay: 0.5 }}
        >
          {formatTime(lastUpdated)}
        </motion.p>
      )}
    </motion.div>
  );
};