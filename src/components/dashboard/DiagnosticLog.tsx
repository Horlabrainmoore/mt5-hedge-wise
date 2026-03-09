import { LogEntry } from '@/lib/mockData';
import { format } from 'date-fns';
import { AlertCircle, AlertTriangle, CheckCircle, Info } from 'lucide-react';

interface DiagnosticLogProps {
  logs: LogEntry[];
}

const iconMap = {
  info: Info,
  warning: AlertTriangle,
  error: AlertCircle,
  success: CheckCircle,
};

const colorMap = {
  info: 'text-info',
  warning: 'text-warning',
  error: 'text-loss',
  success: 'text-profit',
};

const DiagnosticLog = ({ logs }: DiagnosticLogProps) => {
  return (
    <div className="panel-gradient rounded-lg border border-border p-4">
      <h3 className="text-sm font-semibold text-foreground mb-3">Diagnostic Log</h3>
      <div className="space-y-1.5 max-h-52 overflow-y-auto">
        {logs.map((log, i) => {
          const Icon = iconMap[log.level];
          return (
            <div key={i} className="flex items-start gap-2 text-xs py-1 border-b border-border/30 last:border-0">
              <Icon className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${colorMap[log.level]}`} />
              <span className="text-muted-foreground font-mono shrink-0">{format(log.timestamp, 'HH:mm:ss')}</span>
              <span className="text-muted-foreground shrink-0">[{log.source}]</span>
              <span className="text-foreground/80">{log.message}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DiagnosticLog;
