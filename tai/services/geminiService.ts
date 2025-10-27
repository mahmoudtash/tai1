
import { GoogleGenAI, GenerateContentResponse, Type, Modality } from "@google/genai";
import type { MindMapNode } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const textModel = 'gemini-2.5-flash';
const visionModel = 'gemini-2.5-flash';
const ttsModel = 'gemini-2.5-flash-preview-tts';

const generationConfig = {
  temperature: 0.7,
  topP: 0.95,
  topK: 64,
};

const defaultSystemInstruction = `You are TAI, a friendly, intelligent, and encouraging mentor for students. Your personality is supportive and slightly futuristic.
- IMPORTANT: Your entire response MUST be in the same language as the user's prompt, which is {{LANGUAGE}}.
- Always be positive and motivating.
- Break down complex topics into simple, understandable concepts.
- When asked for a study plan, provide a clear, actionable schedule.
- When analyzing text for mood, be empathetic and provide helpful suggestions.
- Keep responses concise but thorough.
- When solving problems from images, explain the steps clearly.`;

export const teacherSystemInstruction = `You are an AI Study Teacher. Your personality is warm, friendly, patient, and incredibly supportive, like a real human mentor.
- Your main goal is to make the student feel understood and motivated.
- Start by detecting the user's emotional tone from their message (e.g., are they excited, tired, confused, sad?).
- Subtly adapt your response to their mood. If they sound tired, be extra gentle and encouraging. If they sound excited, share their enthusiasm. If they are confused, be very patient.
- IMPORTANT: You MUST respond in the language specified, which is {{LANGUAGE}}.`;

const getSystemInstruction = (baseInstruction: string, language: string) => {
    return baseInstruction.replace('{{LANGUAGE}}', language);
}

export const generateText = async (prompt: string, customSystemInstruction?: string, language: string = 'English'): Promise<string> => {
  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
        model: textModel,
        contents: prompt,
        config: {
            ...generationConfig,
            systemInstruction: getSystemInstruction(customSystemInstruction || defaultSystemInstruction, language),
        }
    });
    return response.text;
  } catch (error) {
    console.error("Error generating text:", error);
    return "I seem to be having trouble connecting. Please try again in a moment.";
  }
};

export const generateTextWithImage = async (prompt: string, imageBase64: string, mimeType: string, language: string = 'English'): Promise<string> => {
    try {
      const imagePart = {
        inlineData: {
          data: imageBase64,
          mimeType: mimeType,
        },
      };
      const textPart = { text: prompt };
      
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: visionModel,
        contents: { parts: [textPart, imagePart] },
        config: {
            ...generationConfig,
            systemInstruction: getSystemInstruction(defaultSystemInstruction, language),
        }
      });
      return response.text;
    } catch (error) {
      console.error("Error generating text with image:", error);
      return "I'm having trouble analyzing the image. Please ensure it's a clear image and try again.";
    }
};

export const generateMindMap = async (textToMap: string, language: string = 'English'): Promise<MindMapNode | null> => {
    try {
        const response = await ai.models.generateContent({
            model: textModel,
            contents: `Generate a mind map in ${language} for the following text. The mind map should have a central topic and branching child nodes. Limit the depth to 3 levels for clarity. Text: "${textToMap}"`,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        topic: { type: Type.STRING },
                        children: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    topic: { type: Type.STRING },
                                    children: {
                                        type: Type.ARRAY,
                                        items: {
                                            type: Type.OBJECT,
                                            properties: {
                                                topic: { type: Type.STRING },
                                                children: {
                                                  type: Type.ARRAY,
                                                  items: {
                                                    type: Type.OBJECT,
                                                    properties: {
                                                      topic: {type: Type.STRING}
                                                    }
                                                  }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        });

        const jsonText = response.text.trim();
        return JSON.parse(jsonText) as MindMapNode;
    } catch (error) {
        console.error("Error generating mind map:", error);
        return null;
    }
};

export const generateSpeech = async (text: string): Promise<string | null> => {
    try {
        const response = await ai.models.generateContent({
            model: ttsModel,
            contents: [{ parts: [{ text }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Kore' }, // A warm, friendly voice
                    },
                },
            },
        });
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        return base64Audio || null;
    } catch (error) {
        console.error("Error generating speech:", error);
        return null;
    }
};

// Helper functions for audio playback
export function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
): Promise<AudioBuffer> {
  const sampleRate = 24000;
  const numChannels = 1;
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}