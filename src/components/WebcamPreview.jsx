import { useEffect, useRef } from 'react';
import { CAM_PAD_X, CAM_PAD_Y, WEBCAM_WIDTH, WEBCAM_HEIGHT } from '../utils/constants';
import './WebcamPreview.css';

export default function WebcamPreview({ stream }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (stream) {
      video.srcObject = stream;
      video.play().catch(() => {});
    } else {
      video.srcObject = null;
    }
  }, [stream]);

  // Active zone rectangle in preview coordinates
  const zoneLeft = CAM_PAD_X * WEBCAM_WIDTH;
  const zoneTop = CAM_PAD_Y * WEBCAM_HEIGHT;
  const zoneW = (1 - 2 * CAM_PAD_X) * WEBCAM_WIDTH;
  const zoneH = (1 - 2 * CAM_PAD_Y) * WEBCAM_HEIGHT;

  return (
    <div className="webcam-preview">
      <video ref={videoRef} autoPlay muted playsInline />
      {/* Dim area outside the active zone */}
      <div className="webcam-dim webcam-dim-top" style={{ height: zoneTop }} />
      <div className="webcam-dim webcam-dim-bottom" style={{ height: zoneTop }} />
      <div className="webcam-dim webcam-dim-left" style={{ top: zoneTop, height: zoneH, width: zoneLeft }} />
      <div className="webcam-dim webcam-dim-right" style={{ top: zoneTop, height: zoneH, width: zoneLeft }} />
      {/* Active zone border */}
      <div
        className="webcam-zone"
        style={{
          left: zoneLeft,
          top: zoneTop,
          width: zoneW,
          height: zoneH,
        }}
      />
    </div>
  );
}
