"use client";

import React from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export function Input({
  className = "",
  label,
  error,
  leftIcon,
  rightIcon,
  id,
  type = "text",
  ...props
}: InputProps) {
  return (
    <div className="flex flex-col space-y-1.5 w-full">
      {label && (
        <label
          htmlFor={id}
          className="block font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-cyan-400/80"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center w-full">
        {leftIcon && (
          <div className="absolute left-3.5 flex items-center justify-center pointer-events-none text-zinc-550">
            {leftIcon}
          </div>
        )}
        <input
          id={id}
          type={type}
          className={`w-full bg-slate-100 dark:bg-[#040914] border text-xs font-mono text-slate-900 dark:text-cyan-50 placeholder:text-slate-400 dark:placeholder:text-slate-500 rounded-[4px] py-3 surface-3d-inset focus:outline-none focus:ring-2 focus:ring-cyan-500/40 focus:border-cyan-400 transition-all duration-150
            ${leftIcon ? "pl-10" : "pl-4"}
            ${rightIcon ? "pr-10" : "pr-4"}
            ${error ? "border-red-500/60 hover:border-red-500 focus:ring-red-500/30" : "border-slate-300 dark:border-cyan-500/25 hover:border-cyan-500/50"}
            ${className}
          `}
          {...props}
        />
        {rightIcon && (
          <div className="absolute right-3.5 flex items-center justify-center pointer-events-none text-zinc-550">
            {rightIcon}
          </div>
        )}
      </div>
      {error && (
        <span className="text-[10px] font-semibold text-red-400 mt-1 pl-1 flex items-center gap-1.5 animate-pulse">
          {error}
        </span>
      )}
    </div>
  );
}
