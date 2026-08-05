import React from 'react';
import { MOCK_ENTRIES } from '@/data/mock-data';
import { Link } from 'wouter';

export default function Home() {
  const featuredEntry = MOCK_ENTRIES[0];
  const recentEntries = MOCK_ENTRIES.slice(1, 4);

  return (
    <div className="animate-in fade-in duration-1000" data-testid="page-home">
      {/* Featured Entry */}
      <section className="mb-24 md:mb-40" data-testid="featured-entry">
        <div className="max-w-3xl">
          <p className="text-muted-foreground font-sans text-xs tracking-widest uppercase mb-6" data-testid="featured-date">
            {featuredEntry.date} &mdash; Featured
          </p>
          <Link href={`/archive`} className="group block">
            <h2 className="text-4xl md:text-6xl leading-[1.1] text-foreground group-hover:text-accent transition-colors duration-500 mb-8" data-testid="featured-title">
              {featuredEntry.title}
            </h2>
          </Link>
          <p className="text-lg md:text-xl text-foreground/80 leading-relaxed font-serif mb-8" data-testid="featured-excerpt">
            {featuredEntry.excerpt}
          </p>
          <div className="flex items-center gap-4 text-sm font-sans text-muted-foreground" data-testid="featured-author">
            <span className="w-8 h-[1px] bg-border"></span>
            {featuredEntry.author}
          </div>
        </div>
      </section>

      {/* Grid of recent entries */}
      <section data-testid="recent-entries">
        <div className="flex items-baseline justify-between mb-12 border-b border-border/40 pb-4">
          <h3 className="font-sans text-sm tracking-widest uppercase text-foreground/60">Selected Records</h3>
          <Link href="/archive" className="font-sans text-xs tracking-widest uppercase text-accent hover:text-foreground transition-colors">
            View Complete Archive
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-8">
          {recentEntries.map((entry) => (
            <article key={entry.id} className="group" data-testid={`recent-entry-${entry.id}`}>
              <p className="text-muted-foreground font-sans text-xs tracking-wider mb-4 border-l border-accent/30 pl-3">
                {entry.date}
              </p>
              <Link href={`/archive`} className="block">
                <h4 className="text-2xl font-serif mb-4 group-hover:text-accent transition-colors duration-500 line-clamp-2">
                  {entry.title}
                </h4>
              </Link>
              <p className="text-foreground/70 text-base font-serif leading-relaxed mb-6 line-clamp-3">
                {entry.excerpt}
              </p>
              <p className="text-xs font-sans text-muted-foreground uppercase tracking-widest">
                By {entry.author}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
