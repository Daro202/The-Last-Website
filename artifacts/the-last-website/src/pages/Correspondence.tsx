import React from 'react';
import { motion } from 'framer-motion';
import { MOCK_CORRESPONDENCE } from '@/data/mock-data';
import { staggerContainer, staggerChild, VIEWPORT_ONCE } from '@/lib/animations';

export default function Correspondence() {
  return (
    <div data-testid="page-correspondence">

      {/* Page header */}
      <motion.header
        className="mb-20 md:mb-28"
        initial="hidden"
        animate="visible"
        variants={staggerContainer}
      >
        <motion.h1
          variants={staggerChild}
          data-testid="correspondence-title"
          style={{
            fontFamily: '"Cormorant Garamond", Georgia, serif',
            fontSize: 'clamp(2.2rem, 4.5vw, 5rem)',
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
          Internal Correspondence Log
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
          A selectively declassified index of internal communications, memos,
          and administrative directives. The texts themselves remain restricted
          to authorized personnel.
        </motion.p>
      </motion.header>

      {/* Table */}
      <motion.div
        className="overflow-x-auto pb-8"
        data-testid="correspondence-table"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.9, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
      >
        <table
          className="w-full text-left whitespace-nowrap"
          style={{ minWidth: '820px', borderCollapse: 'collapse' }}
        >
          <thead>
            <tr
              style={{
                borderBottom: '1px solid hsl(var(--border) / 0.5)',
              }}
            >
              {['Index Ref', 'Date (Y.M.D)', 'Sender', 'Recipient', 'Subject Line', 'Status'].map(
                (col, i) => (
                  <th
                    key={col}
                    style={{
                      padding: i === 0 ? '0.9rem 2rem 0.9rem 0' : i === 5 ? '0.9rem 0 0.9rem 2rem' : '0.9rem 2rem',
                      fontFamily: 'var(--app-font-sans)',
                      fontSize: '0.6rem',
                      letterSpacing: '0.2em',
                      textTransform: 'uppercase',
                      color: 'hsl(var(--muted-foreground) / 0.7)',
                      fontWeight: 400,
                      textAlign: i === 5 ? 'right' : 'left',
                      width: i === 4 ? '100%' : undefined,
                    }}
                  >
                    {col}
                  </th>
                )
              )}
            </tr>
          </thead>

          <motion.tbody
            initial="hidden"
            whileInView="visible"
            viewport={VIEWPORT_ONCE}
            variants={staggerContainer}
          >
            {MOCK_CORRESPONDENCE.map((item, i) => (
              <motion.tr
                key={item.id}
                data-testid={`correspondence-row-${item.id}`}
                variants={staggerChild}
                style={{
                  borderBottom: '1px solid hsl(var(--border) / 0.22)',
                  transition: 'background-color 300ms ease',
                  cursor: 'default',
                }}
                onMouseEnter={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'hsl(var(--foreground) / 0.025)')}
                onMouseLeave={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'transparent')}
              >
                {/* Index ref */}
                <td
                  style={{
                    padding: '1.2rem 2rem 1.2rem 0',
                    fontFamily: 'var(--app-font-mono)',
                    fontSize: '0.68rem',
                    letterSpacing: '0.06em',
                    color: 'hsl(var(--muted-foreground))',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {item.id}
                </td>

                {/* Date */}
                <td
                  style={{
                    padding: '1.2rem 2rem',
                    fontFamily: 'var(--app-font-sans)',
                    fontSize: '0.75rem',
                    letterSpacing: '0.08em',
                    color: 'hsl(var(--foreground) / 0.7)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {item.date}
                </td>

                {/* Sender */}
                <td
                  style={{
                    padding: '1.2rem 2rem',
                    fontFamily: 'var(--app-font-sans)',
                    fontSize: '0.82rem',
                    color: 'hsl(var(--foreground) / 0.88)',
                  }}
                >
                  {item.sender}
                </td>

                {/* Recipient */}
                <td
                  style={{
                    padding: '1.2rem 2rem',
                    fontFamily: 'var(--app-font-sans)',
                    fontSize: '0.82rem',
                    color: 'hsl(var(--foreground) / 0.65)',
                  }}
                >
                  {item.recipient}
                </td>

                {/* Subject */}
                <td
                  style={{
                    padding: '1.2rem 2rem',
                    fontFamily: '"Cormorant Garamond", Georgia, serif',
                    fontSize: '1rem',
                    letterSpacing: '0.01em',
                    color: 'hsl(var(--foreground))',
                    maxWidth: '320px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    transition: 'color 300ms ease',
                  }}
                  onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'hsl(var(--accent))')}
                  onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'hsl(var(--foreground))')}
                >
                  {item.subject}
                </td>

                {/* Status badge */}
                <td style={{ padding: '1.2rem 0 1.2rem 2rem', textAlign: 'right' }}>
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '0.25rem 0.65rem',
                      fontSize: '0.575rem',
                      letterSpacing: '0.18em',
                      textTransform: 'uppercase',
                      fontFamily: 'var(--app-font-sans)',
                      border: `1px solid ${
                        item.status === 'Denied'
                          ? 'hsl(var(--destructive) / 0.35)'
                          : item.status === 'Resolved' ||
                            item.status === 'Archived' ||
                            item.status === 'Implemented' ||
                            item.status === 'Preserved'
                          ? 'hsl(var(--border) / 0.7)'
                          : 'hsl(var(--accent) / 0.4)'
                      }`,
                      color:
                        item.status === 'Denied'
                          ? 'hsl(var(--destructive) / 0.8)'
                          : item.status === 'Resolved' ||
                            item.status === 'Archived' ||
                            item.status === 'Implemented' ||
                            item.status === 'Preserved'
                          ? 'hsl(var(--muted-foreground))'
                          : 'hsl(var(--accent))',
                    }}
                  >
                    {item.status}
                  </span>
                </td>
              </motion.tr>
            ))}
          </motion.tbody>
        </table>
      </motion.div>

      {/* Footer note */}
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        style={{
          marginTop: '3rem',
          paddingTop: '2rem',
          borderTop: '1px solid hsl(var(--border) / 0.25)',
          textAlign: 'center',
          fontFamily: 'var(--app-font-sans)',
          fontSize: '0.6rem',
          letterSpacing: '0.2em',
          textTransform: 'uppercase',
          color: 'hsl(var(--muted-foreground) / 0.5)',
        }}
      >
        End of publicly available records.
      </motion.div>
    </div>
  );
}
