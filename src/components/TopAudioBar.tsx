import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2, Volume2, VolumeX, Home } from 'lucide-react';
import { audioEngine } from '../utils/audioEngine';

interface Props {
  muted: boolean;
  volume: number;
  onToggleMute: () => void;
  onVolumeChange: (v: number) => void;
  onHome?: () => void;
  compact?: boolean;
}

export const TopAudioBar: React.FC<Props> = ({
  muted,
  volume,
  onToggleMute,
  onVolumeChange,
  onHome,
  compact = false,
}) => {
  const [isFs, setIsFs] = useState(false);

  useEffect(() => {
    const onFsChange = () => setIsFs(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    audioEngine.playButtonClick();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted in iframe
    }
  };

  return (
    <div className="flex items-center gap-2 shrink-0">
      {onHome && (
        <button
          type="button"
          onClick={() => {
            audioEngine.playButtonClick();
            onHome();
          }}
          title="Về trang chủ"
          className="btn-3d-white h-11 px-3 rounded-2xl flex items-center gap-1.5 text-sky-700 font-extrabold text-sm whitespace-nowrap shrink-0"
        >
          <Home className="w-5 h-5" />
          {!compact && <span className="hidden sm:inline">Trang chủ</span>}
        </button>
      )}

      <div className="btn-3d-white h-11 px-2.5 rounded-2xl flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            audioEngine.unlock();
            onToggleMute();
          }}
          title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          className="p-1 text-sky-700 hover:text-sky-900 transition-colors"
          aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
        >
          {muted || volume === 0 ? <VolumeX className="w-5 h-5 text-rose-500" /> : <Volume2 className="w-5 h-5" />}
        </button>
        {!compact && (
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => {
              audioEngine.unlock();
              onVolumeChange(parseFloat(e.target.value));
            }}
            aria-label="Âm lượng"
            className="w-20 accent-sky-500 cursor-pointer"
          />
        )}
      </div>

      <button
        type="button"
        onClick={toggleFullscreen}
        title={isFs ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
        className="btn-3d-white h-11 w-11 rounded-2xl flex items-center justify-center text-sky-700 shrink-0"
        aria-label={isFs ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
      >
        {isFs ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
      </button>
    </div>
  );
};
