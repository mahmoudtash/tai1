import React, { useState, useRef, useEffect } from 'react';
import type { Message, Plugin } from '../types';
import { generateText, generateTextWithImage, generateSpeech, decode, decodeAudioData } from '../services/geminiService';
import { SendIcon, MicIcon, ImageIcon, MindMapIcon, SpeakerIcon } from './Icons';
import { useLanguage } from '../contexts/LanguageContext';

interface ChatViewProps {
  addXP: (amount: number) => void;
  trackSubject: (subject: string) => void;
  activePlugin: Plugin;
  onGenerateMindMap: (text: string) => void;
  isTtsEnabled: boolean;
}

const AssistantOrb: React.FC = () => {
    const { t } = useLanguage();
    return (
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary-accent to-secondary animate-orb"></div>
          <div className="text-sm text-main-text/80">{t('aiThinking')}</div>
        </div>
    );
};

export const ChatView: React.FC<ChatViewProps> = ({ addXP, trackSubject, activePlugin, onGenerateMindMap, isTtsEnabled }) => {
  const { t, currentLanguage } = useLanguage();
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', text: t('chatWelcome'), sender: 'ai' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [image, setImage] = useState<{ file: File, preview: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const speechRecognition = useRef<any | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const [audioQueue, setAudioQueue] = useState<string[]>([]);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  
  const handleSendRef = useRef(handleSend);
  
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    handleSendRef.current = handleSend;
  });
  
  useEffect(() => {
     if ('webkitSpeechRecognition' in window) {
      const recognition = new (window as any).webkitSpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = currentLanguage.code;
      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        handleSendRef.current(transcript);
      };
      speechRecognition.current = recognition;
    }
  }, [currentLanguage.code]);

   useEffect(() => {
    if (!isPlayingAudio && audioQueue.length > 0) {
      const audioData = audioQueue[0];
      playAudio(audioData);
      setAudioQueue(prev => prev.slice(1));
    }
  }, [audioQueue, isPlayingAudio]);

  async function playAudio(base64Audio: string) {
    if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const audioContext = audioContextRef.current;
    
    setIsPlayingAudio(true);
    try {
        const decodedData = decode(base64Audio);
        const audioBuffer = await decodeAudioData(decodedData, audioContext);
        const source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContext.destination);
        source.start();
        source.onended = () => setIsPlayingAudio(false);
    } catch (error) {
        console.error("Error playing audio:", error);
        setIsPlayingAudio(false);
    }
  };

  async function handleSend(text?: string) {
    const currentInput = text || input;
    if (currentInput.trim() === '' && !image) return;

    const userMessage: Message = { id: Date.now().toString(), text: currentInput, sender: 'user', image: image?.preview };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setImage(null);
    setIsTyping(true);

    try {
      let aiResponseText = '';
      if (image && image.file) {
        const reader = new FileReader();
        reader.readAsDataURL(image.file);
        reader.onloadend = async () => {
          const base64String = (reader.result as string).split(',')[1];
          aiResponseText = await generateTextWithImage(currentInput, base64String, image.file.type, currentLanguage.name);
          addAiMessage(aiResponseText);
          addXP(20);
        };
      } else {
        aiResponseText = await generateText(currentInput, activePlugin.systemInstruction, currentLanguage.name);
        if (currentInput.toLowerCase().includes('subject')) {
            trackSubject(currentInput.split('subject')[1].trim() || 'General');
        }
        addAiMessage(aiResponseText);
        addXP(10);
      }
    } catch (error) {
        console.error(error);
        addAiMessage(t('errorGeneral'));
    }
  };
  
  async function addAiMessage(text: string) {
      const aiMessage: Message = { id: Date.now().toString() + '-ai', text, sender: 'ai' };
      setMessages(prev => [...prev, aiMessage]);
      setIsTyping(false);

      if (isTtsEnabled) {
          const audioData = await generateSpeech(text);
          if (audioData) {
            setAudioQueue(prev => [...prev, audioData]);
          }
      }
  }
  
  const speakText = async (text: string) => {
      const audioData = await generateSpeech(text);
      if (audioData) playAudio(audioData);
  }

  const handleMicClick = () => {
    if (isListening) {
      speechRecognition.current?.stop();
    } else {
      speechRecognition.current?.start();
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImage({ file, preview: URL.createObjectURL(file) });
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-200px)] max-h-[800px] bg-black/20 backdrop-blur-md rounded-2xl border border-primary-accent/20 shadow-xl shadow-primary-accent/10">
      <div className="flex-grow p-6 overflow-y-auto">
        {messages.map((msg, index) => (
          <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} mb-4 animate-fadeIn group`} style={{animationDelay: `${index * 50}ms`}}>
            <div className={`max-w-md p-4 rounded-3xl relative ${msg.sender === 'user' ? 'bg-secondary text-white rounded-br-lg' : 'bg-gray-700/50 text-main-text rounded-bl-lg border border-primary-accent/30'}`}>
              {msg.image && <img src={msg.image} alt="upload preview" className="rounded-lg mb-2 max-h-48" />}
              <p className="whitespace-pre-wrap" dir={t('textDirection')}>{msg.text}</p>
              {msg.sender === 'ai' && (
                <div className="absolute -bottom-4 right-0 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => speakText(msg.text)} className="p-1.5 bg-secondary/70 backdrop-blur-sm rounded-full text-white hover:bg-secondary transition-all" aria-label={t('readAloud')}><SpeakerIcon className="w-4 h-4" /></button>
                    <button onClick={() => onGenerateMindMap(msg.text)} className="p-1.5 bg-secondary/70 backdrop-blur-sm rounded-full text-white hover:bg-secondary transition-all" aria-label={t('generateMindMap')}><MindMapIcon className="w-4 h-4" /></button>
                </div>
              )}
            </div>
          </div>
        ))}
        {isTyping && <div className="flex justify-start mb-4"><AssistantOrb/></div>}
        <div ref={chatEndRef} />
      </div>

      <div className="p-4 border-t border-primary-accent/20">
        {image && (
          <div className="relative w-24 h-24 mb-2">
            <img src={image.preview} alt="preview" className="w-full h-full object-cover rounded-lg" />
            <button onClick={() => setImage(null)} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center">&times;</button>
          </div>
        )}
        <div className="flex items-center bg-gray-800/50 rounded-full p-2 border border-secondary/50 focus-within:border-primary-accent transition-all duration-300">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder={t('chatPlaceholder')}
            className="flex-grow bg-transparent focus:outline-none px-4"
          />
          <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />
          <button onClick={() => fileInputRef.current?.click()} className="p-2 text-main-text/70 hover:text-primary-accent transition-colors">
            <ImageIcon className="w-6 h-6" />
          </button>
          <button onClick={handleMicClick} className={`p-2 transition-colors ${isListening ? 'text-red-500 animate-pulse' : 'text-main-text/70 hover:text-primary-accent'}`}>
            <MicIcon className="w-6 h-6" />
          </button>
          <button onClick={() => handleSend()} className="p-2 bg-secondary rounded-full text-white hover:bg-primary-accent transition-all duration-300 transform hover:scale-110">
            <SendIcon className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
};