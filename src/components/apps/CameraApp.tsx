import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, RefreshCw, Video } from 'lucide-react';
import type { UserProfile } from '../../types/os';

interface CameraAppProps {
  profile: UserProfile;
  onUpdateProfile: (profile: UserProfile) => void;
}

export const CameraApp: React.FC<CameraAppProps> = ({ profile, onUpdateProfile }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [liveStream, setLiveStream] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let active = true;

    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: { width: 640, height: 480 } })
        .then((s) => {
          if (!active) {
            s.getTracks().forEach((t) => t.stop());
            return;
          }
          stream = s;
          setLiveStream(true);
          if (videoRef.current) {
            videoRef.current.srcObject = s;
          }
        })
        .catch(() => {
          if (active) setLiveStream(false);
        });
    }

    return () => {
      active = false;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const handleCapture = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (liveStream && videoRef.current && videoRef.current.videoWidth > 0) {
      const vw = videoRef.current.videoWidth;
      const vh = videoRef.current.videoHeight;
      const size = Math.min(vw, vh);
      ctx.drawImage(
        videoRef.current,
        (vw - size) / 2,
        (vh - size) / 2,
        size,
        size,
        0,
        0,
        256,
        256,
      );
      setCapturedUrl(canvas.toDataURL('image/jpeg', 0.82));
      setSavedToast(false);
      return;
    }

    // Studio fallback portrait card if no hardware webcam is attached
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#0078D4');
    grad.addColorStop(1, '#0F172A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.arc(128, 108, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const initials = `${profile.firstName?.[0] || 'W'}${profile.lastName?.[0] || 'U'}`.toUpperCase();
    ctx.fillText(initials, 128, 110);
    ctx.font = '14px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText(new Date().toLocaleTimeString(), 128, 206);
    setCapturedUrl(canvas.toDataURL('image/jpeg', 0.85));
    setSavedToast(false);
  };

  const handleSetAsProfilePicture = () => {
    if (!capturedUrl) return;
    onUpdateProfile({
      ...profile,
      avatarUrl: capturedUrl,
    });
    setSavedToast(true);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#141414] text-white">
      <div className="flex-1 min-h-0 relative flex items-center justify-center overflow-hidden p-4">
        {capturedUrl ? (
          <img
            src={capturedUrl}
            alt="Captured camera snapshot"
            className="max-h-full max-w-full rounded-[8px] object-contain border border-white/10 shadow-2xl"
          />
        ) : liveStream ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover rounded-[8px]"
          />
        ) : (
          <div className="w-full h-full rounded-[8px] bg-gradient-to-br from-[#1C2A3A] via-[#0F172A] to-[#0A0F1A] border border-white/10 flex flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center">
              <Video className="w-8 h-8 text-[#60CDFF]" />
            </div>
            <div className="text-sm font-medium">Windows Camera Studio Preview</div>
            <p className="text-xs text-slate-400 max-w-xs">
              Click the shutter button below to capture a snapshot you can set as your Windows account picture.
            </p>
          </div>
        )}
      </div>

      {/* Camera Bottom Control Bar */}
      <div className="h-16 px-5 bg-[#1F1F1F] border-t border-white/10 flex items-center justify-between gap-3">
        <div className="text-xs text-slate-300">
          {liveStream ? 'Live Webcam' : 'Studio Mode'}
        </div>

        <button
          type="button"
          aria-label="Take photo"
          onClick={handleCapture}
          className="w-11 h-11 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-lg ring-4 ring-white/25 hover:scale-105 active:scale-95 transition-transform"
        >
          <Camera className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 min-w-[140px] justify-end">
          {capturedUrl && (
            <>
              <button
                type="button"
                onClick={() => setCapturedUrl(null)}
                className="px-2.5 py-1.5 rounded-[5px] bg-white/10 hover:bg-white/15 text-xs flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retake</span>
              </button>
              <button
                type="button"
                onClick={handleSetAsProfilePicture}
                className="px-3 py-1.5 rounded-[5px] bg-[#0067C0] hover:bg-[#005BA6] text-xs font-medium flex items-center gap-1"
              >
                {savedToast ? <Check className="w-3.5 h-3.5" /> : null}
                <span>{savedToast ? 'Profile Updated' : 'Set as Avatar'}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
