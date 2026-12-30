import React from 'react';

/** Small reusable toolbar button used throughout the Design Studio. */
export default function IconButton({
  children,
  onClick,
  title,
  active = false,
  disabled = false,
}) {
  const className = `icon-btn ${active ? 'active' : ''}`;

  return (
    <button
      className={className}
      onClick={onClick}
      title={title}
      disabled={disabled}
      type="button"
    >
      {children}
    </button>
  );
}
