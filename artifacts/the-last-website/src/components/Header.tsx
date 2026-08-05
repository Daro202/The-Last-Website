import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { EASE_CINEMATIC } from '@/lib/animations';

// ─── Nav link with left-to-right underline draw on hover ─────────────────────

interface NavLinkProps {
  href: string;
  label: string;
  isActive: boolean;
  testId: string;
  onClick?: () => void;
}

function NavLink({ href, label, isActive, testId, onClick }: NavLinkProps) {
  return (
    <Link
      href={href}
      data-testid={testId}
      onClick={onClick}
      style={{ position: 'relative', display: 'inline-block' }}
      className="group/nav"
    >
      <span
        style={{
          color: isActive
            ? 'hsl(var(--accent))'
            : 'hsl(var(--foreground) / 0.72)',
          fontSize: '0.75rem',
          letterSpacing: '0.14em',
          textTransform: 'uppercase' as const,
          fontFamily: 'var(--app-font-sans)',
          fontWeight: 400,
          transition: 'color 400ms ease',
          display: 'inline-block',
          lineHeight: 1,
        }}
        onMouseEnter={e => {
          if (!isActive) (e.currentTarget as HTMLElement).style.color = 'hsl(var(--foreground))';
        }}
        onMouseLeave={e => {
          if (!isActive) (e.currentTarget as HTMLElement).style.color = 'hsl(var(--foreground) / 0.72)';
        }}
      >
        {label}
      </span>
      {/* Underline: draws left-to-right on hover, instantly retracts */}
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          bottom: '-3px',
          left: 0,
          right: 0,
          height: '1px',
          backgroundColor: isActive ? 'hsl(var(--accent))' : 'hsl(var(--foreground))',
          transformOrigin: 'left center',
          transform: isActive ? 'scaleX(1)' : 'scaleX(0)',
          transition: isActive ? 'none' : 'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="group-hover/nav:[transform:scaleX(1)]"
      />
    </Link>
  );
}

// ─── Hamburger icon ────────────────────────────────────────────────────────────

function HamburgerIcon({ open }: { open: boolean }) {
  return (
    <div
      aria-hidden="true"
      style={{
        width: '20px',
        height: '14px',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <span
        style={{
          display: 'block',
          height: '1px',
          backgroundColor: 'hsl(var(--foreground))',
          transformOrigin: 'left center',
          transform: open ? 'rotate(45deg) translateY(-0.5px)' : 'none',
          transition: 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
      <span
        style={{
          display: 'block',
          height: '1px',
          backgroundColor: 'hsl(var(--foreground))',
          opacity: open ? 0 : 1,
          transition: 'opacity 200ms ease',
        }}
      />
      <span
        style={{
          display: 'block',
          height: '1px',
          backgroundColor: 'hsl(var(--foreground))',
          transformOrigin: 'left center',
          transform: open ? 'rotate(-45deg) translateY(0.5px)' : 'none',
          transition: 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
    </div>
  );
}

// ─── Header ────────────────────────────────────────────────────────────────────

export function Header() {
  const [location] = useLocation();
  const [scrolled, setScrolled]       = useState(false);
  const [mobileOpen, setMobileOpen]   = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => { setMobileOpen(false); }, [location]);

  // Close mobile menu on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMobileOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const navItems = [
    { href: '/',               label: 'Journal' },
    { href: '/archive',        label: 'Archive' },
    { href: '/field-notes',    label: 'Field Notes' },
    { href: '/correspondence', label: 'Correspondence' },
    { href: '/about',          label: 'About' },
  ];

  // ── Nav stagger variants (desktop) ──────────────────────────────────────────
  const navContainer = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.06, delayChildren: 0.18 } },
  };
  const navItem = {
    hidden:  { opacity: 0, y: -8 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE_CINEMATIC } },
  };

  // ── Mobile drawer variants ──────────────────────────────────────────────────
  const drawerVariants: import('framer-motion').Variants = {
    hidden:  { opacity: 0, y: -8 },
    visible: { opacity: 1, y: 0,  transition: { duration: 0.28, ease: EASE_CINEMATIC } },
    exit:    { opacity: 0, y: -6, transition: { duration: 0.18, ease: EASE_CINEMATIC } },
  };
  // Drawer items use a custom function variant — typed separately
  const drawerItemVariants = {
    hidden:  { opacity: 0, x: -8 },
    visible: (i: number): import('framer-motion').TargetAndTransition => ({
      opacity: 1, x: 0,
      transition: { duration: 0.32, delay: i * 0.05, ease: EASE_CINEMATIC },
    }),
  } satisfies import('framer-motion').Variants;

  return (
    <header
      data-testid="site-header"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        width: '100%',
        transition: 'background-color 350ms ease, backdrop-filter 350ms ease, border-color 350ms ease',
        backgroundColor: scrolled || mobileOpen ? 'hsla(43, 29%, 95%, 0.96)' : 'transparent',
        backdropFilter: scrolled || mobileOpen ? 'blur(18px) saturate(160%)' : 'none',
        WebkitBackdropFilter: scrolled || mobileOpen ? 'blur(18px) saturate(160%)' : 'none',
        borderBottom: `1px solid ${scrolled || mobileOpen ? 'hsl(38, 11%, 81%, 0.5)' : 'transparent'}`,
      }}
    >
      {/* ── Main bar ─────────────────────────────────────────────────────────── */}
      <div
        className="mx-auto px-6 md:px-12"
        style={{
          maxWidth: '1200px',
          paddingTop:    scrolled ? '1.1rem' : '1.75rem',
          paddingBottom: scrolled ? '1.1rem' : '1.75rem',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          transition: 'padding 400ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Wordmark */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, ease: EASE_CINEMATIC, delay: 0.05 }}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}
        >
          <Link href="/" data-testid="link-home-logo" style={{ display: 'inline-block' }}>
            <h1
              style={{
                fontFamily: '"Cormorant Garamond", Georgia, serif',
                fontSize: scrolled ? '1.35rem' : '1.7rem',
                fontWeight: 400,
                letterSpacing: '-0.01em',
                color: 'hsl(var(--foreground))',
                lineHeight: 1,
                transition: 'font-size 400ms cubic-bezier(0.22, 1, 0.36, 1), color 300ms ease',
                fontFeatureSettings: '"liga" 1, "kern" 1',
                fontOpticalSizing: 'auto',
              }}
              onMouseEnter={e => (e.currentTarget.style.color = 'hsl(var(--accent))')}
              onMouseLeave={e => (e.currentTarget.style.color = 'hsl(var(--foreground))')}
            >
              The Last Website
            </h1>
          </Link>
          {!scrolled && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              style={{
                fontFamily: 'var(--app-font-sans)',
                fontSize: '0.625rem',
                letterSpacing: '0.22em',
                textTransform: 'uppercase',
                color: 'hsl(var(--muted-foreground) / 0.7)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              Vol.&#8202;XIV — Est.&#8202;2009
            </motion.span>
          )}
        </motion.div>

        {/* Desktop navigation — hidden below md breakpoint */}
        <motion.nav
          data-testid="site-navigation"
          variants={navContainer}
          initial="hidden"
          animate="visible"
          className="hidden md:flex"
          style={{ gap: '2.25rem', alignItems: 'center' }}
        >
          {navItems.map((item) => {
            const isActive =
              location === item.href ||
              (item.href !== '/' && location.startsWith(item.href));
            return (
              <motion.div key={item.href} variants={navItem}>
                <NavLink
                  href={item.href}
                  label={item.label}
                  isActive={isActive}
                  testId={`nav-link-${item.label.toLowerCase().replace(' ', '-')}`}
                />
              </motion.div>
            );
          })}
        </motion.nav>

        {/* Mobile hamburger button — visible below md breakpoint */}
        <button
          className="flex md:hidden"
          onClick={() => setMobileOpen(v => !v)}
          aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav"
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '4px',
            lineHeight: 0,
          }}
        >
          <HamburgerIcon open={mobileOpen} />
        </button>
      </div>

      {/* ── Mobile drawer ─────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            id="mobile-nav"
            data-testid="mobile-navigation"
            variants={drawerVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="md:hidden px-6"
            style={{
              paddingBottom: '1.75rem',
              borderTop: '1px solid hsl(var(--border) / 0.3)',
            }}
          >
            <ul
              style={{
                listStyle: 'none',
                margin: 0,
                padding: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: '0',
              }}
            >
              {navItems.map((item, i) => {
                const isActive =
                  location === item.href ||
                  (item.href !== '/' && location.startsWith(item.href));
                return (
                  <motion.li
                    key={item.href}
                    custom={i}
                    variants={drawerItemVariants}
                    initial="hidden"
                    animate="visible"
                    style={{
                      borderBottom: '1px solid hsl(var(--border) / 0.2)',
                      padding: '1rem 0',
                    }}
                  >
                    <NavLink
                      href={item.href}
                      label={item.label}
                      isActive={isActive}
                      testId={`mobile-nav-link-${item.label.toLowerCase().replace(' ', '-')}`}
                      onClick={() => setMobileOpen(false)}
                    />
                  </motion.li>
                );
              })}
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
