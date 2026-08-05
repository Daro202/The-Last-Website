import React from "react";
import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="animate-in fade-in duration-1000 min-h-[50vh] flex flex-col items-center justify-center text-center" data-testid="page-not-found">
      <h1 className="text-5xl font-serif mb-6">404</h1>
      <p className="text-xl font-serif text-foreground/80 mb-12">
        The requested record could not be located in the archive.
      </p>
      <Link href="/" className="font-sans text-xs tracking-widest uppercase text-accent hover:text-foreground transition-colors border-b border-accent hover:border-foreground pb-1">
        Return to Index
      </Link>
    </div>
  );
}
