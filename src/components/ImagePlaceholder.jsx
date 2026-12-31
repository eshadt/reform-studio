
import React from 'react';
import { ImagePlus } from 'lucide-react';
import { IMAGE_PLACEHOLDERS } from '../config/imagePlaceholders.js';

export default function ImagePlaceholder({
  name,
  className = '',
  alt,
  fit = 'cover',
  showGuide = true
}) {
  const image = IMAGE_PLACEHOLDERS[name];

  if (!image) {
    if (!showGuide) return null;

    return (
      <div
        className={`image-placeholder ${className}`}
        role="img"
        aria-label="Missing image configuration"
      >
        <ImagePlus size={25} />
        <span>Image placeholder</span>
      </div>
    );
  }

  if (!image.src && !showGuide) return null;

  const imageUrl = image.src
    ? `${import.meta.env.BASE_URL}${image.src.replace(/^\/+/, '')}`
    : '';

  return (
    <div className={`image-placeholder ${className} ${image.src ? 'has-image' : ''}`}>
      {image.src ? (
        <img
          src={imageUrl}
          alt={alt || image.label}
          style={{ objectFit: fit }}
        />
      ) : (
        <div className="image-placeholder-guide">
          <ImagePlus size={25} />
          <strong>{image.label}</strong>
          <span>{image.recommended}</span>
          <small>ADD IMAGE IN: src/config/imagePlaceholders.js</small>
        </div>
      )}
    </div>
  );
}
