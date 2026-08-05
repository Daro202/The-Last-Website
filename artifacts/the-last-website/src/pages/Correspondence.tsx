import React from 'react';
import { MOCK_CORRESPONDENCE } from '@/data/mock-data';

export default function Correspondence() {
  return (
    <div className="animate-in fade-in duration-1000" data-testid="page-correspondence">
      <header className="mb-16 md:mb-24">
        <h1 className="text-4xl md:text-5xl font-serif mb-6" data-testid="correspondence-title">Internal Correspondence log</h1>
        <p className="text-foreground/60 font-sans text-sm md:text-base max-w-xl leading-relaxed">
          A selectively declassified index of internal communications, memos, and administrative directives. The texts themselves remain restricted to authorized personnel.
        </p>
      </header>

      <div className="overflow-x-auto pb-8" data-testid="correspondence-table">
        <table className="w-full text-left font-sans text-sm whitespace-nowrap min-w-[800px]">
          <thead>
            <tr className="border-b-2 border-border/60 text-muted-foreground tracking-widest uppercase text-xs">
              <th className="py-4 pl-4 pr-8 font-normal">Index Ref</th>
              <th className="py-4 px-8 font-normal">Date (Y.M.D)</th>
              <th className="py-4 px-8 font-normal">Sender</th>
              <th className="py-4 px-8 font-normal">Recipient</th>
              <th className="py-4 px-8 font-normal w-full">Subject Line</th>
              <th className="py-4 pl-8 pr-4 font-normal text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/30">
            {MOCK_CORRESPONDENCE.map((item, i) => (
              <tr 
                key={item.id} 
                className="hover:bg-foreground/[0.02] transition-colors duration-300 group"
                data-testid={`correspondence-row-${item.id}`}
              >
                <td className="py-5 pl-4 pr-8 text-muted-foreground font-mono text-xs">
                  {item.id}
                </td>
                <td className="py-5 px-8 text-foreground/80 tracking-wider">
                  {item.date}
                </td>
                <td className="py-5 px-8 text-foreground/90">
                  {item.sender}
                </td>
                <td className="py-5 px-8 text-foreground/70">
                  {item.recipient}
                </td>
                <td className="py-5 px-8 text-foreground font-serif text-base tracking-wide truncate max-w-[300px] group-hover:text-accent transition-colors duration-300">
                  {item.subject}
                </td>
                <td className="py-5 pl-8 pr-4 text-right">
                  <span className={`inline-block px-3 py-1 text-[10px] uppercase tracking-widest border ${
                    item.status === 'Resolved' || item.status === 'Archived' || item.status === 'Implemented' || item.status === 'Preserved'
                      ? 'border-border text-muted-foreground'
                      : item.status === 'Denied' 
                      ? 'border-destructive/30 text-destructive/80'
                      : 'border-accent/30 text-accent'
                  }`}>
                    {item.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      <div className="mt-12 text-center text-xs font-sans text-muted-foreground uppercase tracking-widest">
        End of publicly available records.
      </div>
    </div>
  );
}
