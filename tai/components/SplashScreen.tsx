import React, { useState, useEffect, useRef } from 'react';
import { generateSpeech, decode, decodeAudioData } from '../services/geminiService';
import { useLanguage } from '../contexts/LanguageContext';

interface SplashScreenProps {
  onStart: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onStart }) => {
  const { t } = useLanguage();
  const [welcomeText, setWelcomeText] = useState('');
  const [audioData, setAudioData] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    const initWelcome = async () => {
      const hasVisited = localStorage.getItem('hasVisited');
      
      const textToSpeak = hasVisited ? t('welcomeBackMessage') : t('welcomeFirstTime');
      setWelcomeText(textToSpeak);
      
      try {
        const speech = await generateSpeech(textToSpeak);
        setAudioData(speech);
      } catch (error) {
        console.error("Failed to generate welcome speech:", error);
      } finally {
        setIsLoading(false);
      }
    };
    initWelcome();
  }, [t]);

  const playAudio = async (base64Audio: string) => {
    if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const audioContext = audioContextRef.current;
    
    try {
        const decodedData = decode(base64Audio);
        const audioBuffer = await decodeAudioData(decodedData, audioContext);
        const source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContext.destination);
        source.start();
    } catch (error) {
        console.error("Error playing audio:", error);
    }
  };

  const handleStart = () => {
    if (audioData) {
      playAudio(audioData);
    }
    localStorage.setItem('hasVisited', 'true');
    onStart();
  };

  return (
    <div className="fixed inset-0 bg-background flex flex-col items-center justify-center z-[200] p-4">
      <div className="text-center animate-fadeIn" style={{ animationDuration: '1.5s' }}>
        <h1 className="text-4xl md:text-5xl font-orbitron font-bold text-primary-accent animate-glow">
          {t('appTitle')}
        </h1>
        <p className="text-lg text-main-text/80 mt-4 max-w-2xl" dir={t('textDirection')}>
          {welcomeText || t('loadingText')}
        </p>
        
        <div className="mt-12">
          {isLoading ? (
            <div className="w-12 h-12 border-4 border-primary-accent border-t-transparent rounded-full animate-spin mx-auto"></div>
          ) : (
            <button
              onClick={handleStart}
              className="px-8 py-4 bg-secondary rounded-full text-white font-bold font-orbitron text-xl hover:bg-primary-accent transition-all duration-300 transform hover:scale-110 shadow-lg shadow-primary-accent/20 focus:outline-none focus:ring-4 focus:ring-primary-accent/50"
            >
              {t('beginButton')}
            </button>
          )}
        </div>
      </div>
      <footer className="absolute bottom-6 text-main-text/50 text-sm">
        <p>{t('footerText')}</p>
      </footer>
    </div>
  );
};
