"use client";

import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export function Button({
  children,
  className = "",
  variant = "primary",
  size = "md",
  isLoading = false,
  leftIcon,
  rightIcon,
  disabled,
  ...props
}: ButtonProps) {
  const baseStyles = "inline-flex items-center justify-center font-bold tracking-wide transition-all duration-150 select-none outline-none disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none";

  const variants = {
    primary: "bg-gradient-to-b from-cyan-500 via-sky-600 to-indigo-700 hover:from-cyan-400 hover:to-indigo-600 text-white border border-cyan-300/50 border-b-indigo-950/80 btn-3d cursor-pointer",
    secondary: "bg-gradient-to-b from-surface to-surface-subtle border border-border hover:border-accent-border text-foreground btn-3d cursor-pointer",
    outline: "bg-surface/60 border border-border hover:border-accent-border hover:bg-accent-soft text-foreground shadow-sm active:translate-y-[1px] cursor-pointer",
    danger: "bg-gradient-to-b from-rose-500 via-red-600 to-rose-800 hover:from-rose-400 hover:to-red-600 text-white border border-rose-300/40 border-b-rose-950/80 btn-3d cursor-pointer",
    ghost: "bg-transparent border border-transparent hover:bg-accent-soft text-muted-foreground hover:text-accent active:translate-y-[1px] cursor-pointer"
  };

  const sizes = {
    sm: "px-3.5 py-2 text-[11px] tracking-wider uppercase rounded-[4px]",
    md: "px-4.5 py-2.5 text-xs rounded-[4px]",
    lg: "px-6 py-3.5 text-sm rounded-[5px]"
  };

  return (
    <button
      disabled={disabled || isLoading}
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {isLoading && (
        <svg
          className="animate-spin -ml-1 mr-2 h-3.5 w-3.5 text-current"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      )}
      {!isLoading && leftIcon && <span className="mr-2 inline-flex">{leftIcon}</span>}
      {children}
      {!isLoading && rightIcon && <span className="ml-2 inline-flex">{rightIcon}</span>}
    </button>
  );
}
