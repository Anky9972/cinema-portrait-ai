import { useState, useCallback } from 'react';
import { OllamaService } from '../services/HybridImageService';
import { GeminiService } from '../services/geminiService';

export const useImageGeneration = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const generateImages = useCallback(async (
    files: File[],
    styles: any[],
    provider: string,
    model: string,
    apiKey?: string
  ) => {
    setIsLoading(true);
    setError(null);
    setProgress(0);

    try {
      let service: OllamaService | GeminiService;
      
      if (provider === 'ollama') {
        service = new OllamaService();
        const available = await service.isAvailable();
        if (!available) {
          throw new Error('Ollama is not running. Please start Ollama first.');
        }
      } else if (provider === 'gemini') {
        if (!apiKey) throw new Error('Gemini API key required');
        service = new GeminiService(apiKey);
      } else {
        throw new Error('Unsupported provider');
      }

      const totalGenerations = files.length * styles.length;
      let completed = 0;
      const results = [];

      for (const file of files) {
        for (const style of styles) {
          const combinedPrompt = `${style.prompt}, style intensity: ${style.intensity}%`;
          
          const generatedSrc = await service.generateImage(file, combinedPrompt, model);
          
          results.push({
            id: `${style.id}-${Date.now()}-${Math.random()}`,
            src: generatedSrc,
            promptTitle: style.title,
            modelUsed: model,
            style: style.id,
            timestamp: Date.now(),
          });

          completed++;
          setProgress((completed / totalGenerations) * 100);
        }
      }

      return results;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Generation failed';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
      setProgress(0);
    }
  }, []);

  return {
    generateImages,
    isLoading,
    progress,
    error,
    setError,
  };
};