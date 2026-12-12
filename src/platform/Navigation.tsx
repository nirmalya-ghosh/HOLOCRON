import mark from '../assets/codemargin-mark.svg';
import React from 'react';

const destinations = [
  ['Practice', '/practice'],
  ['Setter Studio', '/workbench'],
  ['Contests', '/contests'],
  ['Audit demo', '/#studio'],
];

export default function Navigation() {
  return <header className="navigation">
    <a href="/" className="wordmark" aria-label="CodeMargiN home"><img className="brandMark" src={mark} alt="" width="33" height="33"/>CodeMargiN</a>
    <nav aria-label="Primary navigation">
      {destinations.map(([label, href]) => <a key={href} href={href}
        aria-current={location.pathname === href ? 'page' : undefined}>{label}</a>)}
      <a href="https://github.com/nirmalya-ghosh/HOLOCRON" target="_blank" rel="noopener noreferrer" aria-label="GitHub repository (opens in a new tab)">GitHub <span aria-hidden="true">↗</span></a>
    </nav>
  </header>;
}
