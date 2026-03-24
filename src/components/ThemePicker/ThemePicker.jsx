import React, { useState, useEffect, useRef } from 'react';
import './ThemePicker.css';

export function ThemePicker({ currentTheme, setTheme, themes }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div className="theme-picker-wrapper" ref={ref}>
      <button
        className="theme-toggle"
        onClick={() => setOpen(!open)}
        title="切换主题"
      >
        ⚙
      </button>

      {open && (
        <div className="theme-dropdown">
          {themes.map((theme) => (
            <button
              key={theme.id}
              className={`theme-option ${currentTheme === theme.id ? 'active' : ''}`}
              onClick={() => { setTheme(theme.id); setOpen(false); }}
            >
              <div className="theme-preview-swatches">
                {theme.preview.map((color, i) => (
                  <div key={i} className="theme-swatch" style={{ background: color }} />
                ))}
              </div>
              <span>{theme.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
