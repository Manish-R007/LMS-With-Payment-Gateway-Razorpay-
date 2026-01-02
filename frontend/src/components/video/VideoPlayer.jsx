import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, Loader, AlertCircle, Download, ExternalLink, RefreshCw } from 'lucide-react';

const VideoPlayer = ({ src, title, className = '' }) => {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const [error, setError] = useState(null);
  const [videoInfo, setVideoInfo] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    console.log('🎬 VideoPlayer mounted with src:', src);
    
    // Reset states when src changes
    setIsPlaying(false);
    setIsLoading(true);
    setError(null);
    setCurrentTime(0);
    setDuration(0);
    setVideoInfo(null);
    setRetryCount(0);

    if (src) {
      testVideoAccessibility(src);
    }
  }, [src]);

  const testVideoAccessibility = async (videoUrl) => {
    try {
      console.log('🔍 Testing video URL accessibility:', videoUrl);
      
      // For Cloudinary URLs, we need to handle them differently
      if (videoUrl.includes('cloudinary.com')) {
        console.log('☁️ Cloudinary video detected');
        setVideoInfo({
          accessible: true, // Assume Cloudinary URLs are accessible
          isCloudinary: true,
          contentType: 'video/mp4'
        });
        return;
      }
      
      // Test with a HEAD request for non-Cloudinary URLs
      const response = await fetch(videoUrl, { method: 'HEAD' });
      console.log('🔍 HEAD request status:', response.status);
      
      if (response.ok) {
        setVideoInfo({
          contentType: response.headers.get('content-type'),
          contentLength: response.headers.get('content-length'),
          accessible: true
        });
      } else {
        setVideoInfo({
          accessible: false,
          status: response.status,
          statusText: response.statusText
        });
      }
    } catch (fetchError) {
      console.error('❌ Error testing video URL:', fetchError);
      setVideoInfo({
        accessible: false,
        error: fetchError.message
      });
    }
  };

  const togglePlay = async () => {
    if (!videoRef.current) return;
    
    try {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        console.log('▶️ Attempting to play video...');
        
        // If video hasn't loaded properly, try to reload it
        if (videoRef.current.readyState < 2) {
          console.log('🔄 Video not ready, loading...');
          videoRef.current.load();
        }
        
        const playPromise = videoRef.current.play();
        
        if (playPromise !== undefined) {
          await playPromise;
          console.log('✅ Video started playing');
          setIsPlaying(true);
        }
      }
    } catch (error) {
      console.error('❌ Error playing video:', error);
      handlePlaybackError(error);
    }
  };

  const handlePlaybackError = (error) => {
    let errorMessage = 'Failed to play video: ' + error.message;
    
    if (error.name === 'NotSupportedError') {
      errorMessage = 'Video format not supported by your browser';
    } else if (error.name === 'NotAllowedError') {
      errorMessage = 'Autoplay not allowed. Please click play to start the video.';
    } else if (error.name === 'AbortError') {
      errorMessage = 'Video playback was aborted';
    } else if (error.name === 'NetworkError') {
      errorMessage = 'Network error occurred while loading the video';
    }
    
    setError(errorMessage);
    setIsPlaying(false);
  };

  const retryPlayback = () => {
    setError(null);
    setRetryCount(prev => prev + 1);
    setIsLoading(true);
    
    // Force reload the video
    if (videoRef.current) {
      videoRef.current.load();
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleVolumeChange = (e) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      setIsMuted(newVolume === 0);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleProgressClick = (e) => {
    if (videoRef.current && duration) {
      const rect = e.currentTarget.getBoundingClientRect();
      const percent = (e.clientX - rect.left) / rect.width;
      videoRef.current.currentTime = percent * duration;
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
      setIsLoading(false);
      console.log('✅ Video metadata loaded, duration:', videoRef.current.duration);
      console.log('✅ Video readyState:', videoRef.current.readyState);
      console.log('✅ Video networkState:', videoRef.current.networkState);
    }
  };

  const handleError = (e) => {
    console.error('❌ Video error event triggered');
    console.error('❌ Video error details:', {
      error: videoRef.current?.error,
      errorCode: videoRef.current?.error?.code,
      errorMessage: videoRef.current?.error?.message,
      networkState: videoRef.current?.networkState,
      readyState: videoRef.current?.readyState
    });
    
    setIsLoading(false);
    
    // Provide more specific error messages
    const error = videoRef.current?.error;
    if (error) {
      switch (error.code) {
        case error.MEDIA_ERR_ABORTED:
          setError('Video playback was aborted.');
          break;
        case error.MEDIA_ERR_NETWORK:
          setError('A network error caused the video download to fail.');
          break;
        case error.MEDIA_ERR_DECODE:
          setError('Video format not supported or file corrupted.');
          break;
        case error.MEDIA_ERR_SRC_NOT_SUPPORTED:
          setError('Video format not supported by your browser.');
          break;
        default:
          setError('Failed to load video. Please check the URL or try again.');
      }
    } else {
      setError('Failed to load video. The video file may be missing or corrupted.');
    }
  };

  const handleCanPlay = () => {
    console.log('✅ Video can play');
    setIsLoading(false);
    setError(null);
  };

  const handleStalled = () => {
    console.log('⚠️ Video stalled - buffering data');
  };

  const handleWaiting = () => {
    console.log('⏳ Video waiting for data');
  };

  const formatTime = (time) => {
    if (!time || isNaN(time)) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const toggleFullscreen = () => {
    if (videoRef.current) {
      if (!document.fullscreenElement) {
        videoRef.current.requestFullscreen().catch(err => {
          console.error('Error attempting to enable fullscreen:', err);
        });
      } else {
        document.exitFullscreen();
      }
    }
  };

  const downloadVideo = () => {
    if (src) {
      const link = document.createElement('a');
      link.href = src;
      link.download = title || 'video.mp4';
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const openInNewTab = () => {
    if (src) {
      window.open(src, '_blank');
    }
  };

  // Optimize Cloudinary URL for better streaming
  const getOptimizedVideoUrl = (url) => {
    if (!url.includes('cloudinary.com')) return url;
    
    // Add streaming optimization parameters to Cloudinary URL
    if (!url.includes('/q_auto/') && !url.includes('/f_auto/')) {
      // Insert optimization parameters before the filename
      const parts = url.split('/upload/');
      if (parts.length === 2) {
        return `${parts[0]}/upload/q_auto,f_auto/${parts[1]}`;
      }
    }
    return url;
  };

  // Handle case when src is undefined
  if (!src) {
    return (
      <div className={`relative bg-black rounded-lg overflow-hidden flex items-center justify-center ${className}`}>
        <div className="text-center text-white p-8">
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-yellow-500" />
          <h3 className="text-lg font-semibold mb-2">Video Not Available</h3>
          <p className="text-gray-300">This lecture doesn't have a video file yet.</p>
          <p className="text-sm text-gray-400 mt-2">Please contact the instructor.</p>
        </div>
      </div>
    );
  }

  // If there's an error, show error message with more details
  if (error) {
    return (
      <div className={`relative bg-black rounded-lg overflow-hidden flex items-center justify-center ${className}`}>
        <div className="text-center text-white p-8 max-w-md">
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-red-500" />
          <h3 className="text-lg font-semibold mb-2">Video Playback Error</h3>
          <p className="text-gray-300 mb-4">{error}</p>
          
          {videoInfo && (
            <div className="text-left bg-black bg-opacity-50 p-3 rounded mb-4 text-sm">
              <p><strong>URL:</strong> {src}</p>
              <p><strong>URL Test:</strong> {videoInfo.accessible ? '✅ Accessible' : '❌ Not Accessible'}</p>
              {videoInfo.isCloudinary && <p><strong>Platform:</strong> ☁️ Cloudinary</p>}
              {videoInfo.contentType && <p><strong>Type:</strong> {videoInfo.contentType}</p>}
              {videoInfo.contentLength && <p><strong>Size:</strong> {Math.round(videoInfo.contentLength / 1024 / 1024)}MB</p>}
              {videoInfo.status && <p><strong>HTTP Status:</strong> {videoInfo.status}</p>}
            </div>
          )}
          
          <div className="flex flex-col space-y-3">
            <button
              onClick={retryPlayback}
              className="flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded transition-colors"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry Playback {retryCount > 0 && `(${retryCount})`}
            </button>
            
            <button
              onClick={openInNewTab}
              className="flex items-center justify-center text-blue-400 hover:text-blue-300 text-sm"
            >
              <ExternalLink className="h-4 w-4 mr-1" />
              Open video in new tab
            </button>
            
            <button
              onClick={downloadVideo}
              className="flex items-center justify-center text-green-400 hover:text-green-300 text-sm"
            >
              <Download className="h-4 w-4 mr-1" />
              Download video
            </button>
          </div>
        </div>
      </div>
    );
  }

  const optimizedSrc = getOptimizedVideoUrl(src);

  return (
    <div 
      className={`relative bg-black rounded-lg overflow-hidden ${className}`}
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => setShowControls(false)}
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        src={optimizedSrc}
        className="w-full h-full"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onLoadStart={() => {
          console.log('🔄 Video loading started');
          setIsLoading(true);
        }}
        onCanPlay={handleCanPlay}
        onPlay={() => {
          console.log('▶️ Video playing');
          setIsPlaying(true);
        }}
        onPause={() => {
          console.log('⏸️ Video paused');
          setIsPlaying(false);
        }}
        onEnded={() => {
          console.log('⏹️ Video ended');
          setIsPlaying(false);
        }}
        onError={handleError}
        onStalled={handleStalled}
        onWaiting={handleWaiting}
        preload="auto"
        playsInline
        controls={false} // We're using custom controls
        crossOrigin="anonymous" // Important for CORS
      />

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50">
          <Loader className="h-8 w-8 text-white animate-spin" />
          <span className="ml-2 text-white">Loading video...</span>
        </div>
      )}

      {/* Controls Overlay */}
      {showControls && !isLoading && (
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-4 transition-opacity duration-300">
          
          {/* Progress Bar */}
          <div 
            className="w-full h-2 bg-gray-600 rounded-full mb-4 cursor-pointer"
            onClick={handleProgressClick}
          >
            <div 
              className="h-full bg-red-600 rounded-full transition-all duration-100"
              style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
            />
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              {/* Play/Pause Button */}
              <button
                onClick={togglePlay}
                className="text-white hover:text-gray-300 transition-colors"
                disabled={isLoading}
              >
                {isPlaying ? (
                  <Pause className="h-5 w-5" />
                ) : (
                  <Play className="h-5 w-5" />
                )}
              </button>

              {/* Time Display */}
              <span className="text-white text-sm">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>

              {/* Volume Controls */}
              <div className="flex items-center space-x-2">
                <button
                  onClick={toggleMute}
                  className="text-white hover:text-gray-300 transition-colors"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={volume}
                  onChange={handleVolumeChange}
                  className="w-20 accent-white"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {/* Download Button */}
              <button
                onClick={downloadVideo}
                className="text-white hover:text-gray-300 transition-colors"
                title="Download video"
              >
                <Download className="h-4 w-4" />
              </button>

              {/* Fullscreen Button */}
              <button
                onClick={toggleFullscreen}
                className="text-white hover:text-gray-300 transition-colors"
              >
                <Maximize className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Play Button Overlay when paused and not loading */}
      {!isPlaying && !isLoading && !error && (
        <button
          onClick={togglePlay}
          className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30 hover:bg-opacity-20 transition-all"
        >
          <div className="bg-white bg-opacity-20 rounded-full p-4">
            <Play className="h-12 w-12 text-white" />
          </div>
        </button>
      )}

      {/* Debug info - remove in production */}
      {process.env.NODE_ENV === 'development' && (
        <div className="absolute top-2 left-2 bg-black bg-opacity-70 text-white text-xs p-2 rounded">
          <div>URL: {src ? '✓' : '✗'}</div>
          <div>Cloudinary: {src?.includes('cloudinary.com') ? '✓' : '✗'}</div>
          <div>Loading: {isLoading ? '✓' : '✗'}</div>
          <div>Playing: {isPlaying ? '✓' : '✗'}</div>
          <div>Error: {error ? '✓' : '✗'}</div>
          {videoInfo && (
            <div>Accessible: {videoInfo.accessible ? '✓' : '✗'}</div>
          )}
        </div>
      )}
    </div>
  );
};

export default VideoPlayer;