"use client";

import { useState } from "react";
import { formatCurrency, ExpenseType } from "@/lib/utils";

// SVG icons (16x16px)
const speakerIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 16v-8l8-8v16l-8 8z" />
    <line x1="4" y1="16" x2="12" y2="16" />
    <line x1="4" y1="8" x2="12" y2="8" />
    <path d="M15.09 8a6 6 0 010 8" />
    <path d="M15.09 8a6 6 0 000 8" />
    <line x1="15.09 8" x2="15.09 16" />
  </svg>
);

const truckIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 3v18h18M10 11l-1-1-4 4 1 1" />
    <path d="M3 10h18" />
    <circle cx="16" cy="16" r="2" />
    <circle cx="8" cy="16" r="2" />
  </svg>
);

const warningIcon = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path stroke="none" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM12 8v4"></path>
    <circle cx="12" cy="16" r="1"></circle>
  </svg>
);

const checkIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"></polyline>
  </svg>
);

const xIcon = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="6" y1="18" x2="18" y2="6"></line>
  </svg>
);

interface RegisterExpenseModalProps {
  onClose: () => void;
  store: any;
}

const EXPENSE_TYPES = [
  { value: ExpenseType.ADVERTISING, label: "Pauta/Publicidad", icon: speakerIcon },
  { value: ExpenseType.SHIPPING, label: "Envíos", icon: truckIcon },
  { value: ExpenseType.TRANSPORT, label: "Transporte", icon: truckIcon },
  { value: ExpenseType.OTHER, label: "Otros", icon: warningIcon },
];

export function RegisterExpenseModal({ onClose, store }: RegisterExpenseModalProps) {
  const [expenseType, setExpenseType] = useState<ExpenseType>(ExpenseType.OTHER);
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const handleSubmit = () => {
    if (!amount || !description) {
      alert("Por favor completa todos los campos");
      return;
    }

    const expense = {
      type: expenseType,
      amount: parseInt(amount),
      description,
      createdAt: new Date(date),
      userId: crypto.randomUUID(),
      tenantId: store?.getCurrentTenant?.() || "default",
    };

    store.addExpense(expense);
    
    alert(`Gasto registrado:\n${formatCurrency(parseInt(amount))} - ${description}`);
    onClose();
  };

  const selectedType = EXPENSE_TYPES.find(t => t.value === expenseType);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div 
        className="bg-card rounded-2xl w-full max-w-md p-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-pink-700">Registrar Gasto Operativo</h2>
          <button
            onClick={onClose}
            className="rounded-full p-2 hover:bg-pink-100 transition-colors"
          >
            <svg className="h-5 w-5 text-pink-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="6" y1="18" x2="18" y2="6" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="space-y-4">
          {/* Expense Type */}
          <div>
            <label className="text-xs font-medium text-secondary mb-2">
              Tipo de gasto
            </label>
            <div className="grid grid-cols-2 gap-2">
              {EXPENSE_TYPES.map((type) => {
                const isSelected = expenseType === type.value;
                return (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setExpenseType(type.value)}
                    className={`flex items-center gap-2 p-3 border rounded-lg transition-all ${
                      isSelected
                        ? "border-pink-500 bg-pink-50"
                        : "border-pink-200 hover:border-pink-300"
                    }`}
                  >
                    <span className="text-base">{type.icon}</span>
                    <span className={`text-sm ${isSelected ? 'font-medium text-pink-700' : 'text-secondary'}`}>
                      {type.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date */}
          <div>
            <label className="text-xs font-medium text-secondary mb-1.5 flex items-center gap-2">
              <svg className="h-4 w-4 text-pink-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="3" y1="8" x2="21" y2="8" />
              </svg>
              Fecha
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400 focus:border-pink-400"
            />
          </div>

          {/* Amount */}
          <div>
            <label className="text-xs font-medium text-secondary mb-1.5">
              Monto (COP)
            </label>
            <input
              type="number"
              min={0}
              step={1000}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400 focus:border-pink-400"
              placeholder="0"
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-xs font-medium text-secondary mb-1.5 flex items-center gap-2">
              <svg className="h-4 w-4 text-pink-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 14h2" />
                <path d="M14 14v2" />
                <path d="M8 8h8" />
                <path d="M8 8v8" />
              </svg>
              Descripción
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej: Publicidad en Instagram, envíos de pedidos..."
              rows={3}
              className="w-full px-3 py-2 border border-pink-200 rounded-lg focus:ring-2 focus:ring-pink-400 focus:border-pink-400 resize-none"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-4">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-pink-300 rounded-lg text-pink-700 hover:bg-pink-50 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            className="flex-1 px-4 py-2 bg-pink-500 hover:bg-pink-600 text-white rounded-lg font-medium transition-colors"
          >
            Registrar Gasto
          </button>
        </div>
      </div>
    </div>
  );
}