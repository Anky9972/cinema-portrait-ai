// types.ts
// Define types and interfaces used across the application

import * as React from 'react';

export interface GeneratedImage {
  id: string;
  src: string;
  promptTitle: string;
  modelUsed: string;
  style?: string;
  timestamp: number;
  metadata?: {
    resolution: string;
    processingTime: number;
    settings: any;
  };
}

export interface StylePreset {
  id: string;
  title: string;
  description: string;
  prompt: string;
  category: 'cinematic' | 'artistic' | 'professional' | 'vintage' | 'modern';
  intensity: number;
  thumbnail?: string;
}

export interface ModelProvider {
  id: string;
  name: string;
  type: 'ollama' | 'cloud' | 'api';
  models: ModelConfig[];
  icon: React.ReactNode;
  description: string;
  pricing?: string;
  speed?: 'fast' | 'medium' | 'slow';
  quality?: 'high' | 'medium' | 'low';
}

export interface ModelConfig {
  id: string;
  name: string;
  description: string;
  maxResolution: string;
  supportsBatch: boolean;
  averageTime: number;
}

export type AppState = 'upload' | 'generating' | 'results' | 'settings' | 'gallery';

export interface GenerationSettings {
  background: string;
  resolution: string;
  batchMode: boolean;
  qualityEnhancement: boolean;
  styleIntensity: number;
  customPrompt?: string;
}