"use client";

import { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = "" }: CardProps) {
  return (
    <div 
      className={`bg-card rounded-xl border border-pink-200 shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}