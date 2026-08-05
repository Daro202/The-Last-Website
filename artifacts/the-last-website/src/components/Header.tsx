import React from 'react';
import { Link, useLocation } from 'wouter';

export function Header() {
  const [location] = useLocation();

  const navItems = [
    { href: '/', label: 'Journal' },
    { href: '/archive', label: 'Archive' },
    { href: '/field-notes', label: 'Field Notes' },
    { href: '/correspondence', label: 'Correspondence' },
    { href: '/about', label: 'About' },
  ];

  return (
    <header className="w-full py-12 md:py-20 px-6 md:px-12 flex flex-col md:flex-row md:items-baseline justify-between max-w-[1200px] mx-auto border-b border-border/40" data-testid="site-header">
      <div className="flex flex-col gap-2 mb-8 md:mb-0">
        <Link href="/" className="inline-block" data-testid="link-home-logo">
          <h1 className="text-3xl md:text-4xl text-foreground hover:text-accent transition-colors duration-500">
            The Last Website
          </h1>
        </Link>
        <span className="text-xs uppercase tracking-widest text-muted-foreground font-sans">
          Vol. XIV — Est. 2009
        </span>
      </div>

      <nav className="flex flex-col sm:flex-row gap-4 sm:gap-8 font-sans text-sm tracking-wide text-foreground/80" data-testid="site-navigation">
        {navItems.map((item) => {
          const isActive = location === item.href || (item.href !== '/' && location.startsWith(item.href));
          return (
            <Link 
              key={item.href} 
              href={item.href} 
              className={`hover:text-accent transition-colors duration-500 ${isActive ? 'text-accent' : ''}`}
              data-testid={`nav-link-${item.label.toLowerCase()}`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
