import React from 'react';

export default function About() {
  return (
    <div className="animate-in fade-in duration-1000 max-w-3xl mx-auto" data-testid="page-about">
      <article className="prose prose-lg dark:prose-invert prose-stone font-serif max-w-none prose-headings:font-serif prose-headings:font-normal prose-p:leading-relaxed prose-p:text-foreground/80 prose-hr:border-border/40">
        <h1 className="text-4xl md:text-5xl mb-12 text-center" data-testid="about-title">Institutional Statement</h1>
        
        <p className="first-letter:text-6xl first-letter:float-left first-letter:mr-3 first-letter:-mt-1 first-letter:font-serif first-letter:text-foreground">
          The establishment of this space in the winter of 2009 was prompted by an acute recognition of digital impermanence. We observed that the prevailing modes of online publication were characterized by an aggressive velocity—a ceaseless overwriting of the present moment in anticipation of an immediate future.
        </p>

        <p>
          In response, this architecture was conceived not as a platform for broadcast, but as a repository for slow accumulation. We do not solicit engagement; we provide context. The materials contained herein—observations, records, internal correspondence, and unclassified texts—are preserved without the burden of contemporary relevance.
        </p>

        <hr className="my-12" />

        <h3 className="text-2xl mt-12 mb-6">On Methodology</h3>
        
        <p>
          Our editorial posture is one of deliberate restraint. Entries are published irregularly. There is no predetermined schedule, nor is there an obligation to respond to external events. A text is presented only when its absence becomes more conspicuous than its presence.
        </p>

        <p>
          The authors associated with these records often operate under pseudonymity or initials, reflecting our belief that the individual identity of the contributor is secondary to the weight of the document itself. We prioritize the artifact over the architect.
        </p>

        <h3 className="text-2xl mt-12 mb-6">Access & Permanence</h3>
        
        <p>
          We operate independently of commercial imperatives. There are no subscriptions, no analytics, and no mechanisms for public commentary. The site is maintained through a private endowment intended to secure its continuous operation regardless of fluctuations in digital infrastructure.
        </p>
        
        <p>
          We understand that to the casual visitor, this structure may appear dormant or abandoned. This is an intended consequence of our pacing. The archive does not sleep; it simply does not rush.
        </p>

        <div className="mt-20 pt-8 border-t border-border/40 flex justify-center text-center font-sans text-xs tracking-widest text-muted-foreground uppercase">
          Drafted: November 2009 <br/>
          Last Reviewed: October 2021
        </div>
      </article>
    </div>
  );
}
