import React from 'react';

export function Footer() {
  return (
    <footer className="w-full py-16 px-6 md:px-12 mt-24 max-w-[1200px] mx-auto border-t border-border/40 flex flex-col md:flex-row justify-between text-xs text-muted-foreground font-sans tracking-wide" data-testid="site-footer">
      <div className="mb-8 md:mb-0">
        <p>Preservation of Context.</p>
        <p className="mt-2">New York &mdash; Geneva</p>
      </div>
      
      <div className="text-left md:text-right">
        <p>&copy; 2009 &ndash; {new Date().getFullYear()} The Last Website.</p>
        <p className="mt-2 text-foreground/30 uppercase tracking-widest">Index No. 84.192</p>
      </div>
    </footer>
  );
}
