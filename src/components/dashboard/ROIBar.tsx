"use client";

import { Card } from "@/components/ui/Card";
import { formatCurrency } from "@/lib/utils";

interface ROIBarProps {
  netProfit: number;
  initialCapital: number;
  progress: number;
}

export function ROIBar({ netProfit, initialCapital, progress }: ROIBarProps) {
  const isPositive = netProfit >= 0;
  const barColor = isPositive ? "bg-pink-500" : "bg-orange-500";
  const bgColor = isPositive ? "bg-pink-100" : "bg-orange-100";
  const progressPercent = Math.min(progress, 100);

  return (
    <Card className="p-4">
      <div className="space-y-3">
        {/* Header with label and values */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
          <div className="space-y-1">
            <h3 className="text-sm font-medium text-secondary">
              Recuperación de Inversión Inicial
            </h3>
            <p className="text-xs text-secondary">
              Meta: {formatCurrency(initialCapital)}
            </p>
          </div>
          <div className="text-right space-y-1">
            <p className={`text-sm font-bold ${isPositive ? 'text-pink-700' : 'text-orange-700'}`}>
              Ganancia: {formatCurrency(netProfit)}
            </p>
            <p className="text-xs text-secondary">
              Progreso: {progressPercent.toFixed(1)}%
            </p>
          </div>
        </div>
        
        {/* Progress Bar */}
        <div className={`h-3 rounded-full overflow-hidden ${bgColor}`}>
          <div
            className={`h-full transition-all duration-500 ${barColor}`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        
        {/* Legend */}
        <div className="flex justify-between text-xs text-secondary">
          <span>0%</span>
          <span>{formatCurrency(initialCapital)}</span>
        </div>
      </div>
    </Card>
  );
}