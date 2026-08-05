import React, { ReactNode } from 'react';
import { Header } from './Header';
import { Footer } from './Footer';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground" data-testid="app-layout">
      <Header />
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-6 md:px-12 py-12 md:py-20" data-testid="main-content">
        {children}
      </main>
      <Footer />
    </div>
  );
}
