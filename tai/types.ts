// Fix: Import types from React to resolve namespace error.
import type { FC, SVGProps } from 'react';

export interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  image?: string;
}

export interface UserStats {
  xp: number;
  level: number;
  motivation: number;
  subjects: Record<string, number>;
}

export interface ToastMessage {
  id: number;
  type: 'info' | 'success' | 'error';
  message: string;
}

export interface Plugin {
  id: string;
  name: string;
  description: string;
  // Fix: Use imported types instead of React namespace.
  icon: FC<SVGProps<SVGSVGElement>>;
  systemInstruction: string;
}

export interface MindMapNode {
  topic: string;
  children?: MindMapNode[];
}

export interface Language {
  code: string;
  name: string;
  nativeName: string;
}
