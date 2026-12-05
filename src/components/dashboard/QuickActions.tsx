"use client";

import { Button } from "@/components/ui/Button";

interface QuickActionsProps {
  onNewOrder: () => void;
  onRegisterExpense: () => void;
}

export function QuickActions({ onNewOrder, onRegisterExpense }: QuickActionsProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <Button
        onClick={onNewOrder}
        className="flex-1 sm:flex-none bg-pink-500 hover:bg-pink-600 text-white shadow-sm border border-pink-600"
        size="lg"
      >
        <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
        + Nuevo Pedido
      </Button>
      
      <Button
        onClick={onRegisterExpense}
        variant="outline"
        className="flex-1 sm:flex-none border-pink-300 text-pink-700 hover:bg-pink-50"
        size="lg"
      >
        <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="12" y1="5" x2="12" y2="19" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
        </svg>
        + Registrar Gasto
      </Button>
    </div>
  );
}