
import React from 'react';

export default function MascotGuide({
  mood = 'waving',
  message,
  compact = false,
  className = ''
}) {
  const base = import.meta.env.BASE_URL;

  const poses = {
    waving: `${base}images/mascot/sprout-waving.png`,
    thinking: `${base}images/mascot/sprout-thinking.png`,
    excited: `${base}images/mascot/sprout-excited.png`,
    sleepy: `${base}images/mascot/sprout-sleepy.png`,
    holding: `${base}images/mascot/sprout-holding.png`,
    exploring: `${base}images/mascot/sprout-exploring.png`,
  };

  return (
    <aside className={`mascot-guide ${compact ? 'mascot-guide-compact' : ''} ${className}`}>
      <img
        src={poses[mood] || poses.waving}
        alt={`Sprout mascot ${mood}`}
      />
      {message && <p>{message}</p>}
    </aside>
  );
}
