import React from 'react';

export default function MascotGuide({ mood = 'waving', message, compact = false, className = '' }) {
  const poses = {
    waving: '/images/mascot/sprout-waving.png',
    thinking: '/images/mascot/sprout-thinking.png',
    excited: '/images/mascot/sprout-excited.png',
    sleepy: '/images/mascot/sprout-sleepy.png',
    holding: '/images/mascot/sprout-holding.webp',
    exploring: '/images/mascot/sprout-exploring.png',
  };

  return (
    <aside className={`mascot-guide ${compact ? 'mascot-guide-compact' : ''} ${className}`}>
      <img src={poses[mood] || poses.waving} alt={`Sprout mascot ${mood}`} />
      {message && <p>{message}</p>}
    </aside>
  );
}
