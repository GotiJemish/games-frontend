import React from "react";

const BackgroundBlur: React.FC = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
    <div className="absolute top-[-20%] left-[-10%] w-[60%] aspect-square rounded-full bg-cyan-500/10 dark:bg-cyan-500/15 blur-[120px]" />
    <div className="absolute bottom-[-20%] right-[-10%] w-[60%] aspect-square rounded-full bg-indigo-500/10 dark:bg-indigo-500/15 blur-[120px]" />
  </div>
);

export { BackgroundBlur };
