import React, { useState, useRef, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { GlobeIcon } from './Icons';

interface HeaderProps {
    isHidden: boolean;
}

export const Header: React.FC<HeaderProps> = ({ isHidden }) => {
    const { t, setLanguage, languages, currentLanguage } = useLanguage();
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    if (isHidden) return null;

    const handleLanguageSelect = (langCode: string) => {
        setLanguage(langCode);
        setIsDropdownOpen(false);
    }
    
    return (
        <header className="py-6 text-center transition-opacity duration-500 relative">
            <h1 className="text-4xl md:text-5xl font-orbitron font-bold text-primary-accent animate-glow">
                {t('appTitle')}
            </h1>
            <p className="text-lg text-main-text/80 mt-2">{t('appSubtitle')}</p>

            <div ref={dropdownRef} className="absolute top-4 right-4">
                <button
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="p-3 bg-secondary/50 backdrop-blur-sm rounded-full text-white hover:bg-secondary transition-all duration-300 shadow-lg hover:shadow-secondary/50 focus:outline-none focus:ring-2 focus:ring-primary-accent"
                    aria-label="Change Language"
                >
                    <GlobeIcon className="w-6 h-6" />
                </button>
                {isDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-background/90 border border-primary-accent/30 rounded-lg shadow-2xl z-[100] animate-fadeIn" style={{ animationDuration: '0.2s' }}>
                        <ul className="py-1 max-h-60 overflow-y-auto">
                            {languages.map(lang => (
                                <li key={lang.code}>
                                    <button
                                        onClick={() => handleLanguageSelect(lang.code)}
                                        className={`w-full text-left px-4 py-2 text-sm transition-colors ${currentLanguage.code === lang.code ? 'bg-primary-accent/20 text-primary-accent' : 'text-main-text/80 hover:bg-secondary/50'}`}
                                    >
                                        {lang.nativeName}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </header>
    );
};
