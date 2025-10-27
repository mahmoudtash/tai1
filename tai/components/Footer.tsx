import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';

interface FooterProps {
    isHidden: boolean;
}

export const Footer: React.FC<FooterProps> = ({ isHidden }) => {
    const { t } = useLanguage();
    if (isHidden) return null;
    
    return (
        <footer className="text-center py-4 text-main-text/50 text-sm transition-opacity duration-500">
            <p>{t('footerText')}</p>
        </footer>
    );
};
