import { StylePreset, ModelProvider } from '../types';
import { Server, Cloud, Cpu } from 'lucide-react';

export const MODEL_PROVIDERS: ModelProvider[] = [
  {
    id: 'ollama',
    name: 'Ollama (Local)',
    type: 'ollama',
    models: [
      {
        id: 'llava:13b',
        name: 'LLaVA 13B',
        description: 'High-quality vision model',
        maxResolution: '2048x2048',
        supportsBatch: true,
        averageTime: 30
      },
      {
        id: 'llava:7b',
        name: 'LLaVA 7B',
        description: 'Faster, smaller vision model',
        maxResolution: '1536x1536',
        supportsBatch: true,
        averageTime: 15
      },
      {
        id: 'bakllava',
        name: 'BakLLaVA',
        description: 'Enhanced vision capabilities',
        maxResolution: '2048x2048',
        supportsBatch: false,
        averageTime: 45
      }
    ],
    icon: Server,
    description: 'Run models locally for privacy and speed',
    speed: 'medium',
    quality: 'high'
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    type: 'cloud',
    models: [
      {
        id: 'gemini-2.0-flash-exp',
        name: 'Gemini 2.0 Flash',
        description: 'Latest experimental model',
        maxResolution: '4096x4096',
        supportsBatch: true,
        averageTime: 10
      },
      {
        id: 'gemini-1.5-pro',
        name: 'Gemini 1.5 Pro',
        description: 'High-quality production model',
        maxResolution: '2048x2048',
        supportsBatch: true,
        averageTime: 20
      }
    ],
    icon: Cloud,
    description: 'High-quality cloud-based generation',
    speed: 'fast',
    quality: 'high'
  },
  {
    id: 'openai',
    name: 'OpenAI DALL-E',
    type: 'api',
    models: [
      {
        id: 'dall-e-3',
        name: 'DALL-E 3',
        description: 'Latest image generation model',
        maxResolution: '1024x1024',
        supportsBatch: false,
        averageTime: 25
      }
    ],
    icon: Cpu,
    description: 'Advanced AI image generation',
    speed: 'medium',
    quality: 'high'
  }
];

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'film_noir',
    title: 'Film Noir',
    description: 'Classic black and white cinematic drama',
    category: 'cinematic',
    intensity: 80,
    prompt: 'cinematic film noir portrait with dramatic lighting, high contrast black and white, moody shadows, vintage 1940s aesthetic, professional photography'
  },
  {
    id: 'cyberpunk',
    title: 'Cyberpunk',
    description: 'Futuristic neon-lit urban portrait',
    category: 'modern',
    intensity: 90,
    prompt: 'cyberpunk portrait with neon lighting, futuristic cityscape background, high-tech aesthetic, vibrant colors, blade runner style'
  },
  {
    id: 'golden_hour',
    title: 'Golden Hour',
    description: 'Warm, natural lighting portrait',
    category: 'cinematic',
    intensity: 70,
    prompt: 'golden hour portrait with warm natural lighting, soft shadows, cinematic depth of field, professional photography'
  },
  {
    id: 'professional',
    title: 'Corporate Headshot',
    description: 'Clean, professional business portrait',
    category: 'professional',
    intensity: 60,
    prompt: 'professional corporate headshot, clean background, professional lighting, business attire, high-end photography'
  },
  {
    id: 'vintage',
    title: 'Vintage Film',
    description: '70s retro film aesthetic',
    category: 'vintage',
    intensity: 75,
    prompt: 'vintage 1970s film portrait, warm tones, film grain, retro aesthetic, soft focus, analog photography'
  },
  {
    id: 'artistic',
    title: 'Oil Painting',
    description: 'Classical oil painting style',
    category: 'artistic',
    intensity: 85,
    prompt: 'classical oil painting portrait, Renaissance style, rich colors, artistic brushstrokes, fine art'
  }
];

export const BACKGROUND_OPTIONS = [
  'Urban street at night',
  'Cozy coffee shop',
  'Mountain landscape',
  'Modern office',
  'Art gallery',
  'Rooftop cityscape',
  'Forest path',
  'Beach sunset',
  'Studio backdrop',
  'Abstract gradient'
];