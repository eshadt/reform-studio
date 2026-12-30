import React from 'react';
import { ImagePlus } from 'lucide-react';
import { IMAGE_PLACEHOLDERS } from '../config/imagePlaceholders.js';

/**
 * Displays a real image when its path is configured, otherwise a clear placeholder.
 * Keep image paths in src/config/imagePlaceholders.js rather than editing page markup.
 */
export default function ImagePlaceholder({ name, className = '', alt, fit = 'cover', showGuide = true }) {
  const image = IMAGE_PLACEHOLDERS[name];

  if (!image) {
    if (!showGuide) return null;
    return <div className={`image-placeholder ${className}`} role="img" aria-label="Missing image configuration">
      <ImagePlus size={25} />
      <span>Image placeholder</span>
    </div>;
  }

  if (!image.src && !showGuide) return null;

  return (
    <div className={`image-placeholder ${className} ${image.src ? 'has-image' : ''}`}>
      {/* IMAGE SLOT: add the image path in src/config/imagePlaceholders.js */}
      {image.src ? (
        <img src={image.src} alt={alt || image.label} style={{ objectFit: fit }} />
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
