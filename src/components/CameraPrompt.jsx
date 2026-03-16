import React from 'react';
import './CameraPrompt.css';

export default function CameraPrompt({ status }) {
  if (status === 'active') return null;

  return (
    <div className="camera-prompt">
      {status === 'requesting' && (
        <div className="camera-prompt__content">
          <h2 className="camera-prompt__pulse">
            Allow camera access to draw with hand gestures
          </h2>
        </div>
      )}

      {status === 'denied' && (
        <div className="camera-prompt__content">
          <h2>Camera access denied</h2>
          <p>
            Please allow camera access in your browser settings and reload the
            page.
          </p>
        </div>
      )}
    </div>
  );
}
