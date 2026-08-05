import React from 'react';
import { MOCK_ENTRIES } from '@/data/mock-data';

export default function Archive() {
  // Group entries by year
  const entriesByYear = MOCK_ENTRIES.reduce((acc, entry) => {
    if (!acc[entry.year]) {
      acc[entry.year] = [];
    }
    acc[entry.year].push(entry);
    return acc;
  }, {} as Record<string, typeof MOCK_ENTRIES>);

  // Sort years descending
  const sortedYears = Object.keys(entriesByYear).sort((a, b) => Number(b) - Number(a));

  return (
    <div className="animate-in fade-in duration-1000 max-w-4xl" data-testid="page-archive">
      <header className="mb-20">
        <h1 className="text-4xl md:text-5xl font-serif mb-6" data-testid="archive-title">Archive Index</h1>
        <p className="text-foreground/60 font-sans text-sm md:text-base max-w-xl leading-relaxed">
          A chronological ledger of all published records, statements, and observations. The catalog remains largely immutable following initial publication.
        </p>
      </header>

      <div className="space-y-24" data-testid="archive-list">
        {sortedYears.map((year) => (
          <section key={year} data-testid={`archive-year-${year}`}>
            <h2 className="text-2xl font-serif text-muted-foreground mb-8 border-b border-border/40 pb-4 flex items-baseline justify-between">
              <span>{year}</span>
              <span className="text-xs font-sans uppercase tracking-widest text-border">{entriesByYear[year].length} entries</span>
            </h2>
            
            <div className="flex flex-col gap-12">
              {entriesByYear[year].map((entry) => (
                <article key={entry.id} className="group grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start" data-testid={`archive-entry-${entry.id}`}>
                  <div className="md:col-span-3 font-sans text-xs tracking-wider text-muted-foreground pt-1">
                    {entry.date}
                  </div>
                  
                  <div className="md:col-span-9">
                    <h3 className="text-2xl md:text-3xl font-serif mb-4 group-hover:text-accent transition-colors duration-500 cursor-default">
                      {entry.title}
                    </h3>
                    <p className="text-foreground/80 font-serif leading-relaxed mb-4 max-w-2xl text-lg">
                      {entry.excerpt}
                    </p>
                    <div className="font-sans text-xs tracking-widest text-muted-foreground uppercase flex items-center gap-3">
                      <span className="w-4 h-[1px] bg-border"></span>
                      {entry.author}
                      <span className="text-border/50 px-2">&bull;</span>
                      Ref: {entry.id.toUpperCase()}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
