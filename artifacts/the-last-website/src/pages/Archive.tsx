import React from 'react';
import { motion } from 'framer-motion';
import { MOCK_ENTRIES } from '@/data/mock-data';
import { fadeUp, staggerContainer, staggerChild, VIEWPORT_ONCE } from '@/lib/animations';

export default function Archive() {
  // Group entries by year
  const entriesByYear = MOCK_ENTRIES.reduce((acc, entry) => {
    if (!acc[entry.year]) acc[entry.year] = [];
    acc[entry.year].push(entry);
    return acc;
  }, {} as Record<string, typeof MOCK_ENTRIES>);

  const sortedYears = Object.keys(entriesByYear).sort((a, b) => Number(b) - Number(a));

  return (
    <div data-testid="page-archive">

      {/* Page header */}
      <motion.header
        className="mb-20 md:mb-28"
        initial="hidden"
        animate="visible"
        variants={staggerContainer}
      >
        <motion.h1
          variants={staggerChild}
          data-testid="archive-title"
          style={{
            fontFamily: '"Cormorant Garamond", Georgia, serif',
            fontSize: 'clamp(2.6rem, 5vw, 5.5rem)',
            fontWeight: 400,
            lineHeight: 1.05,
            letterSpacing: '-0.02em',
            color: 'hsl(var(--foreground))',
            fontFeatureSettings: '"liga" 1, "kern" 1',
            fontOpticalSizing: 'auto',
            textWrap: 'balance',
            marginBottom: '1.5rem',
          }}
        >
          Archive Index
        </motion.h1>
        <motion.p
          variants={staggerChild}
          style={{
            color: 'hsl(var(--foreground) / 0.55)',
            fontFamily: 'var(--app-font-sans)',
            fontSize: '0.875rem',
            lineHeight: 1.75,
            maxWidth: '38rem',
          }}
        >
          A chronological ledger of all published records, statements, and observations.
          The catalog remains largely immutable following initial publication.
        </motion.p>
      </motion.header>

      {/* Year sections */}
      <div className="space-y-24 md:space-y-32" data-testid="archive-list">
        {sortedYears.map((year) => (
          <motion.section
            key={year}
            data-testid={`archive-year-${year}`}
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
            variants={staggerContainer}
          >
            {/* Year heading */}
            <motion.div
              variants={fadeUp}
              style={{
                display: 'flex',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                borderBottom: '1px solid hsl(var(--border) / 0.35)',
                paddingBottom: '1rem',
                marginBottom: '2.5rem',
              }}
            >
              <span
                style={{
                  fontFamily: '"Cormorant Garamond", Georgia, serif',
                  fontSize: '1.6rem',
                  fontWeight: 400,
                  color: 'hsl(var(--muted-foreground))',
                  letterSpacing: '-0.01em',
                }}
              >
                {year}
              </span>
              <span
                style={{
                  fontFamily: 'var(--app-font-sans)',
                  fontSize: '0.625rem',
                  letterSpacing: '0.2em',
                  textTransform: 'uppercase',
                  color: 'hsl(var(--border))',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {entriesByYear[year].length}&thinsp;entries
              </span>
            </motion.div>

            {/* Entries */}
            <div className="flex flex-col gap-14">
              {entriesByYear[year].map((entry, i) => (
                <motion.article
                  key={entry.id}
                  data-testid={`archive-entry-${entry.id}`}
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={VIEWPORT_ONCE}
                  transition={{ duration: 0.8, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                  className="group grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start"
                >
                  {/* Date column */}
                  <div
                    className="md:col-span-3"
                    style={{
                      fontFamily: 'var(--app-font-sans)',
                      fontSize: '0.7rem',
                      letterSpacing: '0.1em',
                      color: 'hsl(var(--muted-foreground))',
                      paddingTop: '0.4rem',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {entry.date}
                  </div>

                  {/* Content column */}
                  <div className="md:col-span-9">
                    <h3
                      style={{
                        fontFamily: '"Cormorant Garamond", Georgia, serif',
                        fontSize: 'clamp(1.4rem, 2.5vw, 2.1rem)',
                        fontWeight: 400,
                        lineHeight: 1.15,
                        letterSpacing: '-0.01em',
                        color: 'hsl(var(--foreground))',
                        marginBottom: '0.9rem',
                        transition: 'color 450ms ease',
                        cursor: 'default',
                        fontFeatureSettings: '"liga" 1, "kern" 1',
                        textWrap: 'balance',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.color = 'hsl(var(--accent))')}
                      onMouseLeave={e => (e.currentTarget.style.color = 'hsl(var(--foreground))')}
                    >
                      {entry.title}
                    </h3>
                    <p
                      style={{
                        fontFamily: '"Cormorant Garamond", Georgia, serif',
                        fontSize: '1.05rem',
                        lineHeight: 1.72,
                        color: 'hsl(var(--foreground) / 0.72)',
                        marginBottom: '1rem',
                        maxWidth: '42rem',
                      }}
                    >
                      {entry.excerpt}
                    </p>
                    <div
                      style={{
                        fontFamily: 'var(--app-font-sans)',
                        fontSize: '0.65rem',
                        letterSpacing: '0.18em',
                        textTransform: 'uppercase',
                        color: 'hsl(var(--muted-foreground))',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                      }}
                    >
                      <span
                        style={{
                          width: '1.25rem',
                          height: '1px',
                          backgroundColor: 'hsl(var(--border))',
                          display: 'inline-block',
                        }}
                      />
                      {entry.author}
                      <span style={{ color: 'hsl(var(--border) / 0.5)', padding: '0 0.25rem' }}>
                        &bull;
                      </span>
                      Ref:&thinsp;{entry.id.toUpperCase()}
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          </motion.section>
        ))}
      </div>
    </div>
  );
}
