import React from 'react';

const destinations = [
  ['Practice', '/practice'],
  ['Setter Studio', '/workbench'],
  ['Contests', '/contests'],
  ['Audit demo', '/#studio'],
];

export default function Navigation() {
  return <header className="navigation">
    <a href="/" className="wordmark" aria-label="CodeMargiN home"><span className="brandMark" aria-hidden="true">∕∕</span>CodeMargiN</a>
    <nav aria-label="Primary navigation">
      {destinations.map(([label, href]) => <a key={href} href={href}
        aria-current={location.pathname === href ? 'page' : undefined}>{label}</a>)}
    </nav>
  </header>;
}
