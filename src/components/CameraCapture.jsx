import React, { useRef, useState, useEffect } from 'react';
import { Camera, X, Check, RefreshCw } from 'lucide-react';

export default function CameraCapture({ onCapture, onClose }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' }, 
        audio: false 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Camera access error:", err);
      setError("Could not access camera. Please check permissions.");
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg');
      setCapturedImage(dataUrl);
      stopCamera();
    }
  };

  const retake = () => {
    setCapturedImage(null);
    startCamera();
  };

  const confirm = () => {
    onCapture(capturedImage);
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: '#000',
      zIndex: 2000,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center'
    }}>
      <div style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 2001 }}>
        <button onClick={onClose} style={{ background: 'rgba(0,0,0,0.5)', border: 'none', color: '#fff', padding: '10px', borderRadius: '50%' }}>
          <X size={24} />
        </button>
      </div>

      <div style={{ width: '100%', maxWidth: '500px', height: '100%', maxHeight: '70vh', position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {!capturedImage ? (
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <img 
            src={capturedImage} 
            alt="Captured" 
            style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
          />
        )}
      </div>

      <canvas ref={canvasRef} style={{ display: 'none' }} />

      {error && (
        <div style={{ color: '#ff4d4d', padding: '20px', textAlign: 'center' }}>
          {error}
        </div>
      )}

      <div style={{ padding: '40px', display: 'flex', gap: '20px' }}>
        {!capturedImage ? (
          <button 
            onClick={capturePhoto} 
            className="btn-primary" 
            style={{ width: '70px', height: '70px', borderRadius: '50%', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff', color: '#000' }}
          >
            <div style={{ width: '60px', height: '60px', borderRadius: '50%', border: '2px solid #000' }}></div>
          </button>
        ) : (
          <>
            <button onClick={retake} className="btn-secondary" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <RefreshCw size={20} /> Retake
            </button>
            <button onClick={confirm} className="btn-primary" style={{ display: 'flex', gap: '8px', alignItems: 'center', background: 'var(--accent-green)', color: '#000' }}>
              <Check size={20} /> Use Photo
            </button>
          </>
        )}
      </div>
    </div>
  );
}
