import { Link } from "react-router";
import type { ReactNode, ButtonHTMLAttributes } from "react";

export function Page({
  title,
  subtitle,
  children,
}: {
  title?: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto px-5 pb-28 max-w-[46rem] min-h-dvh">
      {(title || subtitle) && (
        <header className="pt-6 pb-4">
          {title && (
            <h1 className="font-semibold text-3xl tracking-tight">{title}</h1>
          )}
          {subtitle && <p className="opacity-70 mt-1 text-sm">{subtitle}</p>}
        </header>
      )}
      {children}
    </main>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`card p-5 ${className}`}>{children}</div>;
}

export function Pill({ children }: { children: ReactNode }) {
  return (
    <span
      className="inline-flex items-center px-2.5 py-1.5 rounded-full text-xs"
      style={{
        background: "hsl(var(--color-elev-2))",
        border: "1px solid hsl(270 30% 60% / 0.18)",
      }}
    >
      {children}
    </span>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost";
};
export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonProps) {
  if (variant === "ghost") {
    return (
      <button
        {...props}
        className={`inline-flex items-center justify-center px-4 py-3 rounded-xl font-medium transition ${className}`}
        style={{
          background: "hsl(var(--color-elev))",
          border: "1px solid hsl(270 30% 60% / 0.18)",
        }}
      />
    );
  }
  return <button {...props} className={`btn ${className}`} />;
}

export function NavBar({ title, backTo }: { title: string; backTo?: string }) {
  return (
    <div className="flex justify-between items-center gap-2 py-3">
      {backTo ? (
        <Link
          to={backTo}
          className="opacity-80 hover:opacity-100 text-sm"
          aria-label="Back"
        >
          &larr;
        </Link>
      ) : (
        <span className="w-6" aria-hidden />
      )}
      <div className="text-center">
        <div className="font-semibold text-base">{title}</div>
      </div>
      <span className="w-6" aria-hidden />
    </div>
  );
}

export function TechniqueCard({
  name,
  description,
  minutes,
  onClick,
}: {
  name: string;
  description: string;
  minutes: number;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="p-2 w-full text-left active:scale-[.99] transition card"
    >
      <div className="flex flex-1 justify-between items-center gap-3">
        <div className="flex-4">
          <div className="font-medium">{name}</div>
          <div className="opacity-70 mt-1 text-xs">{description}</div>
        </div>
        <span className="flex-1 !px-2.5 !py-1.5 rounded-full text-xs btn">
          {minutes} min
        </span>
      </div>
    </button>
  );
}

export function StatTiles({
  leftLabel,
  leftValue,
  rightLabel,
  rightValue,
}: {
  leftLabel: string;
  leftValue: ReactNode;
  rightLabel: string;
  rightValue: ReactNode;
}) {
  return (
    <div className="gap-4 grid grid-cols-2 mt-auto pt-9 text-center">
      <div className="p-3.5 rounded-xl card">
        <div className="opacity-70 text-xs">{leftLabel}</div>
        <div className="font-medium text-lg">{leftValue}</div>
      </div>
      <div className="p-3.5 rounded-xl card">
        <div className="opacity-70 text-xs">{rightLabel}</div>
        <div className="font-medium text-lg">{rightValue}</div>
      </div>
    </div>
  );
}
