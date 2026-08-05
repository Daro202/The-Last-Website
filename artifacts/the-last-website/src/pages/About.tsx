import React from 'react';
import { motion } from 'framer-motion';
import { fadeUp, staggerContainer, staggerChild, VIEWPORT_ONCE } from '@/lib/animations';

// ─── Animated prose paragraph ─────────────────────────────────────────────────

function AnimPara({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <motion.p
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{ duration: 0.85, delay, ease: [0.22, 1, 0.36, 1] }}
      style={{
        fontFamily: '"Cormorant Garamond", Georgia, serif',
        fontSize: 'clamp(1rem, 1.4vw, 1.15rem)',
        lineHeight: 1.82,
        color: 'hsl(var(--foreground) / 0.78)',
        marginBottom: '1.6rem',
      }}
    >
      {children}
    </motion.p>
  );
}

function AnimHeading({ children }: { children: React.ReactNode }) {
  return (
    <motion.h3
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
      style={{
        fontFamily: '"Cormorant Garamond", Georgia, serif',
        fontSize: 'clamp(1.5rem, 2.5vw, 2rem)',
        fontWeight: 400,
        lineHeight: 1.2,
        letterSpacing: '-0.01em',
        color: 'hsl(var(--foreground))',
        marginTop: '3rem',
        marginBottom: '1.25rem',
        fontFeatureSettings: '"liga" 1, "kern" 1',
      }}
    >
      {children}
    </motion.h3>
  );
}

export default function About() {
  return (
    <div
      data-testid="page-about"
      style={{ maxWidth: '42rem', margin: '0 auto' }}
    >
      {/* Title */}
      <motion.h1
        data-testid="about-title"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        style={{
          fontFamily: '"Cormorant Garamond", Georgia, serif',
          fontSize: 'clamp(2.4rem, 5vw, 5rem)',
          fontWeight: 400,
          lineHeight: 1.05,
          letterSpacing: '-0.025em',
          color: 'hsl(var(--foreground))',
          textAlign: 'center',
          marginBottom: '4rem',
          fontFeatureSettings: '"liga" 1, "kern" 1',
          fontOpticalSizing: 'auto',
          textWrap: 'balance',
        }}
      >
        Institutional Statement
      </motion.h1>

      {/* Opening paragraph with drop cap */}
      <motion.p
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        style={{
          fontFamily: '"Cormorant Garamond", Georgia, serif',
          fontSize: 'clamp(1rem, 1.4vw, 1.15rem)',
          lineHeight: 1.82,
          color: 'hsl(var(--foreground) / 0.78)',
          marginBottom: '1.6rem',
        }}
      >
        {/* Drop cap */}
        <span
          aria-hidden="true"
          style={{
            float: 'left',
            fontFamily: '"Cormorant Garamond", Georgia, serif',
            fontSize: '5.2rem',
            lineHeight: 0.78,
            marginRight: '0.1em',
            marginTop: '0.08em',
            color: 'hsl(var(--foreground))',
            fontWeight: 400,
          }}
        >
          T
        </span>
        he establishment of this space in the winter of 2009 was prompted by an acute
        recognition of digital impermanence. We observed that the prevailing modes of online
        publication were characterized by an aggressive velocity—a ceaseless overwriting of
        the present moment in anticipation of an immediate future.
      </motion.p>

      <AnimPara delay={0.22}>
        In response, this architecture was conceived not as a platform for broadcast, but as
        a repository for slow accumulation. We do not solicit engagement; we provide context.
        The materials contained herein—observations, records, internal correspondence, and
        unclassified texts—are preserved without the burden of contemporary relevance.
      </AnimPara>

      {/* Divider */}
      <motion.hr
        initial={{ scaleX: 0, opacity: 0 }}
        whileInView={{ scaleX: 1, opacity: 1 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        style={{
          border: 'none',
          borderTop: '1px solid hsl(var(--border) / 0.4)',
          margin: '3rem 0',
          transformOrigin: 'left center',
        }}
      />

      <AnimHeading>On Methodology</AnimHeading>

      <AnimPara>
        Our editorial posture is one of deliberate restraint. Entries are published
        irregularly. There is no predetermined schedule, nor is there an obligation to
        respond to external events. A text is presented only when its absence becomes
        more conspicuous than its presence.
      </AnimPara>

      <AnimPara>
        The authors associated with these records often operate under pseudonymity or
        initials, reflecting our belief that the individual identity of the contributor is
        secondary to the weight of the document itself. We prioritize the artifact over the
        architect.
      </AnimPara>

      <AnimHeading>Access &amp; Permanence</AnimHeading>

      <AnimPara>
        We operate independently of commercial imperatives. There are no subscriptions,
        no analytics, and no mechanisms for public commentary. The site is maintained
        through a private endowment intended to secure its continuous operation regardless
        of fluctuations in digital infrastructure.
      </AnimPara>

      <AnimPara>
        We understand that to the casual visitor, this structure may appear dormant or
        abandoned. This is an intended consequence of our pacing. The archive does not
        sleep; it simply does not rush.
      </AnimPara>

      {/* Colophon */}
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        style={{
          marginTop: '5rem',
          paddingTop: '2rem',
          borderTop: '1px solid hsl(var(--border) / 0.35)',
          textAlign: 'center',
          fontFamily: 'var(--app-font-sans)',
          fontSize: '0.6rem',
          letterSpacing: '0.2em',
          textTransform: 'uppercase',
          color: 'hsl(var(--muted-foreground) / 0.55)',
          lineHeight: 2,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        Drafted: November 2009<br />
        Last Reviewed: October 2021
      </motion.div>
    </div>
  );
}
