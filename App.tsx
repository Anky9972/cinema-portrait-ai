// src/App.tsx - Complete Enhanced version with Text-to-Image and Image-to-Image modes
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Upload, Download, Sparkles, CheckCircle, Settings, Palette, Camera, Zap, Users, Share2, Sliders, Eye, RefreshCw, Star, Globe, Cpu, Cloud, Server, History, Save, AlertCircle, Wifi, WifiOff, Type, Image, Wand2 } from 'lucide-react';

// Import localStorage utilities
import { useLocalStorage } from './hooks/useLocalStorage';
import { useImageHistory } from './hooks/useImageHistory';
import { StorageManager, UserPreferences, GenerationSettings, DEFAULT_USER_PREFERENCES, DEFAULT_GENERATION_SETTINGS } from './utils/localStorage';
import { StorageManagerComponent } from './components/StorageManager';
import Header from './components/Header';
import { AppState, StylePreset, GeneratedImage, ModelProvider, GenerationMode } from './types';
import { MODEL_PROVIDERS, STYLE_PRESETS, BACKGROUND_OPTIONS } from './constants';
import ModelSelector from './components/ModelSelector';
import StyleMixer from './components/StyleMixer';
import AdvancedOptions from './components/AdvancedOptions';
import HistoryStep from './components/HistoryStep';
import GenerationStep from './components/GenerationStep';
import ResultsStep from './components/ResultsStep';
import { HybridImageService, GenerationOptions } from './services/HybridImageService';
import { GeminiService } from './services/geminiService';

interface GenerationProgress {
  currentImage: number;
  totalImages: number;
  currentStyle: string;
  currentStep: string;
  progress: number;
}

const App: React.FC = () => {
  console.log("api key", process.env.HUGGINGFACE_TOKEN);
  
  // Persistent state with localStorage
  const [userPreferences, setUserPreferences] = useLocalStorage<UserPreferences>('user_preferences', DEFAULT_USER_PREFERENCES);
  const [generationSettings, setGenerationSettings] = useLocalStorage<GenerationSettings>('generation_settings', DEFAULT_GENERATION_SETTINGS);
  const [selectedStyles, setSelectedStyles] = useLocalStorage<StylePreset[]>('selected_styles', []);
  
  // NEW: Generation mode state
  const [generationMode, setGenerationMode] = useLocalStorage<GenerationMode>('generation_mode', 'text-to-image');
  const [textPrompt, setTextPrompt] = useLocalStorage<string>('text_prompt', '');
  
  // App state
  const [appState, setAppState] = useState<AppState>('upload');
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [generationProgress, setGenerationProgress] = useState<GenerationProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewImages, setPreviewImages] = useState<string[]>([]);
  const [consentChecked, setConsentChecked] = useState(false);
  const [ollamaConnected, setOllamaConnected] = useState<boolean | null>(null);
  
  // Image history hook
  const { addImages } = useImageHistory();
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hybridServiceRef = useRef<HybridImageService | null>(null);

  // Initialize services
  useEffect(() => {
    const initializeServices = async () => {
      try {
        hybridServiceRef.current = new HybridImageService(
          'http://localhost:11434',
          {
            huggingface: process.env.REACT_APP_HUGGINGFACE_TOKEN,
            stability: process.env.REACT_APP_STABILITY_API_KEY,
            replicate: process.env.REACT_APP_REPLICATE_API_TOKEN
          }
        );

        if (userPreferences.selectedProvider === 'ollama') {
          const isConnected = await hybridServiceRef.current.testOllamaConnection();
          setOllamaConnected(isConnected);
          
          if (!isConnected) {
            setError('Cannot connect to Ollama. Please ensure Ollama is running on http://localhost:11434');
          }
        }
      } catch (error) {
        console.error('Failed to initialize services:', error);
        setError('Failed to initialize AI services. Please check your configuration.');
      }
    };

    initializeServices();
  }, [userPreferences.selectedProvider]);

  // Save settings when they change
  useEffect(() => {
    StorageManager.saveUserPreferences(userPreferences);
  }, [userPreferences]);

  useEffect(() => {
    StorageManager.saveGenerationSettings(generationSettings);
  }, [generationSettings]);

  useEffect(() => {
    StorageManager.saveSelectedStyles(selectedStyles);
  }, [selectedStyles]);

  const handleFileChange = async (files: FileList | null) => {
    if (!files) return;
    
    const validFiles: File[] = [];
    const invalidFiles: string[] = [];
    
    for (const file of Array.from(files)) {
      if (HybridImageService.isValidImageFile(file)) {
        const compressedFile = file.size > 5 * 1024 * 1024 
          ? await HybridImageService.compressImage(file)
          : file;
        validFiles.push(compressedFile);
      } else {
        invalidFiles.push(file.name);
      }
    }
    
    if (invalidFiles.length > 0) {
      setError(`Invalid files: ${invalidFiles.join(', ')}. Please upload valid image files (JPEG, PNG, HEIC, WEBP) under 10MB.`);
    }
    
    if (validFiles.length === 0) return;
    
    setUploadedFiles(generationSettings.batchMode ? validFiles : [validFiles[0]]);
    
    const previews = validFiles.map(file => URL.createObjectURL(file));
    setPreviewImages(generationSettings.batchMode ? previews : [previews[0]]);
    
    if (validFiles.length > 0) {
      setError(null);
    }
  };

  const handleGenerate = useCallback(async () => {
    if (!hybridServiceRef.current) {
      setError('Service not initialized. Please refresh the page and try again.');
      return;
    }

    // Validation based on generation mode
    if (generationMode === 'text-to-image') {
      if (!textPrompt.trim()) {
        setError('Please enter a text prompt for generation.');
        return;
      }
    } else if (generationMode === 'image-to-image') {
      if (uploadedFiles.length === 0 || selectedStyles.length === 0) {
        setError('Please upload images and select styles for image-to-image generation.');
        return;
      }
    }

    // Check Ollama connection for local provider (only needed for text-to-image prompt enhancement)
    if (userPreferences.selectedProvider === 'ollama' && generationMode === 'text-to-image' && !ollamaConnected) {
      setError('Ollama is not connected. Please start Ollama and try again.');
      return;
    }
    
    setIsLoading(true);
    setAppState('generating');
    setError(null);
    
    try {
      if (generationMode === 'text-to-image') {
        await handleTextToImageGeneration();
      } else {
        await handleImageToImageGeneration();
      }
      
      setAppState('results');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Generation failed';
      setError(`Generation failed: ${errorMessage}`);
      setAppState('upload');
    } finally {
      setIsLoading(false);
      setGenerationProgress(null);
    }
  }, [uploadedFiles, selectedStyles, textPrompt, generationMode, userPreferences, generationSettings, ollamaConnected, addImages]);

  const handleTextToImageGeneration = async () => {
    const totalGenerations = selectedStyles.length > 0 ? selectedStyles.length : 1;
    let completed = 0;
    const results: GeneratedImage[] = [];
    
    const stylesToUse = selectedStyles.length > 0 ? selectedStyles : [{ 
      id: 'default', 
      title: 'Default Style', 
      prompt: '', 
      intensity: 80 
    }];
    
    for (const style of stylesToUse) {
      setGenerationProgress({
        currentImage: 1,
        totalImages: 1,
        currentStyle: style.title || 'Default',
        currentStep: 'Generating from text...',
        progress: (completed / totalGenerations) * 100
      });
      
      try {
        const finalPrompt = style.prompt ? `${textPrompt}, ${style.prompt}` : textPrompt;
        
        const generationOptions: GenerationOptions = {
          style: style.title || 'default',
          resolution: generationSettings.resolution,
          background: generationSettings.background,
          intensity: style.intensity || 80,
          generationType: 'text-to-image',
          service: userPreferences.selectedProvider === 'ollama' ? 'huggingface' : userPreferences.selectedProvider
        };

        const generatedSrc = await hybridServiceRef.current!.generateImage(
          finalPrompt,
          '',
          userPreferences.selectedModel,
          generationOptions
        );
        
        if (generatedSrc && generatedSrc.trim() !== '') {
          results.push({
            id: `${style.id}-${Date.now()}-${Math.random()}`,
            src: generatedSrc,
            promptTitle: style.title || 'Text Generation',
            modelUsed: userPreferences.selectedModel,
            style: style.id,
            timestamp: Date.now(),
            originalImageIndex: 0,
            generationType: 'text-to-image',
            originalPrompt: textPrompt
          });
        } else {
          throw new Error('Generated image URL is empty');
        }
        
      } catch (styleError) {
        console.error(`Failed to generate with style ${style.title}:`, styleError);
        const errorMessage = styleError instanceof Error ? styleError.message : 'Generation failed';
        results.push({
          id: `${style.id}-${Date.now()}-${Math.random()}-error`,
          src: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDQwMCA0MDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iNDAwIiBmaWxsPSIjMzc0MTUxIi8+Cjx0ZXh0IHg9IjIwMCIgeT0iMTgwIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTYiIGZpbGw9IiM5Q0E3QjciIHRleHQtYW5jaG9yPSJtaWRkbGUiPkdlbmVyYXRpb24gRmFpbGVkPC90ZXh0Pgo8dGV4dCB4PSIyMDAiIHk9IjIyMCIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjEyIiBmaWxsPSIjNjU3Mzg2IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5DbGljayB0byB2aWV3IGVycm9yPC90ZXh0Pgo8L3N2Zz4K',
          promptTitle: `${style.title || 'Text Generation'} (Failed)`,
          modelUsed: userPreferences.selectedModel,
          style: style.id,
          timestamp: Date.now(),
          originalImageIndex: 0,
          error: errorMessage,
          generationType: 'text-to-image',
          originalPrompt: textPrompt
        });
      }
      
      completed++;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    setGeneratedImages(results);
    
    if (userPreferences.autoSave) {
      const successfulResults = results.filter(img => img.src && !img.error);
      if (successfulResults.length > 0) {
        addImages(successfulResults);
      }
    }
  };

  const handleImageToImageGeneration = async () => {
    const totalGenerations = uploadedFiles.length * selectedStyles.length;
    let completed = 0;
    const results: GeneratedImage[] = [];
    
    for (let fileIndex = 0; fileIndex < uploadedFiles.length; fileIndex++) {
      const file = uploadedFiles[fileIndex];
      
      for (let styleIndex = 0; styleIndex < selectedStyles.length; styleIndex++) {
        const style = selectedStyles[styleIndex];
        
        setGenerationProgress({
          currentImage: fileIndex + 1,
          totalImages: uploadedFiles.length,
          currentStyle: style.title,
          currentStep: 'Applying style to image...',
          progress: (completed / totalGenerations) * 100
        });
        
        try {
          const generationOptions: GenerationOptions = {
            style: style.title,
            resolution: generationSettings.resolution,
            background: generationSettings.background,
            intensity: style.intensity || 80,
            generationType: 'image-to-image',
            service: userPreferences.selectedProvider === 'ollama' ? 'huggingface' : userPreferences.selectedProvider
          };

          const generatedSrc = await hybridServiceRef.current!.generateImage(
            file,
            style.prompt,
            userPreferences.selectedModel,
            generationOptions
          );
          
          if (generatedSrc && generatedSrc.trim() !== '') {
            results.push({
              id: `${style.id}-${Date.now()}-${Math.random()}`,
              src: generatedSrc,
              promptTitle: style.title,
              modelUsed: userPreferences.selectedModel,
              style: style.id,
              timestamp: Date.now(),
              originalImageIndex: fileIndex,
              generationType: 'image-to-image'
            });
          } else {
            throw new Error('Generated image URL is empty');
          }
          
        } catch (styleError) {
          console.error(`Failed to generate with style ${style.title}:`, styleError);
          const errorMessage = styleError instanceof Error ? styleError.message : 'Generation failed';
          results.push({
            id: `${style.id}-${Date.now()}-${Math.random()}-error`,
            src: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDQwMCA0MDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iNDAwIiBmaWxsPSIjMzc0MTUxIi8+Cjx0ZXh0IHg9IjIwMCIgeT0iMTgwIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTYiIGZpbGw9IiM5Q0E3QjciIHRleHQtYW5jaG9yPSJtaWRkbGUiPkdlbmVyYXRpb24gRmFpbGVkPC90ZXh0Pgo8dGV4dCB4PSIyMDAiIHk9IjIyMCIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjEyIiBmaWxsPSIjNjU3Mzg2IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5DbGljayB0byB2aWV3IGVycm9yPC90ZXh0Pgo8L3N2Zz4K',
            promptTitle: `${style.title} (Failed)`,
            modelUsed: userPreferences.selectedModel,
            style: style.id,
            timestamp: Date.now(),
            originalImageIndex: fileIndex,
            error: errorMessage,
            generationType: 'image-to-image'
          });
        }
        
        completed++;
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
    
    setGeneratedImages(results);
    
    if (userPreferences.autoSave) {
      const successfulResults = results.filter(img => img.src && !img.error);
      if (successfulResults.length > 0) {
        addImages(successfulResults);
      }
    }
  };

  const handleStartOver = () => {
    setAppState('upload');
    setUploadedFiles([]);
    setPreviewImages([]);
    setGeneratedImages([]);
    setTextPrompt('');
    setError(null);
    setConsentChecked(false);
    setGenerationProgress(null);
  };

  const handleSaveToHistory = useCallback((images: GeneratedImage[]) => {
    addImages(images);
  }, [addImages]);

  const handleProviderChange = async (provider: string) => {
    const selectedProvider = MODEL_PROVIDERS.find(p => p.id === provider);
    setUserPreferences(prev => ({
      ...prev,
      selectedProvider: provider,
      selectedModel: selectedProvider?.models[0] || prev.selectedModel
    }));

    if (provider === 'ollama' && hybridServiceRef.current) {
      setOllamaConnected(null);
      try {
        const isConnected = await hybridServiceRef.current.testOllamaConnection();
        setOllamaConnected(isConnected);
        
        if (!isConnected) {
          setError('Cannot connect to Ollama. Please ensure Ollama is running on http://localhost:11434');
        } else {
          setError(null);
        }
      } catch (error) {
        setOllamaConnected(false);
        setError('Failed to test Ollama connection.');
      }
    } else {
      setOllamaConnected(null);
      setError(null);
    }
  };

  const handleModelChange = (model: string) => {
    setUserPreferences(prev => ({ ...prev, selectedModel: model }));
  };

  const handleSettingChange = (key: keyof GenerationSettings, value: any) => {
    setGenerationSettings(prev => ({ ...prev, [key]: value }));
  };

  const getGenerateButtonDisabled = () => {
    if (isLoading) return true;
    if (!consentChecked) return true;
    
    if (generationMode === 'text-to-image') {
      return !textPrompt.trim() || (userPreferences.selectedProvider === 'ollama' && ollamaConnected === false);
    } else {
      return uploadedFiles.length === 0 || selectedStyles.length === 0 || (userPreferences.selectedProvider === 'ollama' && ollamaConnected === false);
    }
  };

  const getGenerateButtonText = () => {
    if (isLoading) return 'Generating...';
    
    if (generationMode === 'text-to-image') {
      const styleCount = selectedStyles.length || 1;
      return `Generate ${styleCount} Image${styleCount !== 1 ? 's' : ''} from Text`;
    } else {
      const totalCount = uploadedFiles.length * selectedStyles.length;
      return `Generate ${totalCount || ''} Portrait${totalCount !== 1 ? 's' : ''}`;
    }
  };

  const renderConnectionStatus = () => {
    if (userPreferences.selectedProvider !== 'ollama') return null;
    
    return (
      <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${
        ollamaConnected === null 
          ? 'bg-gray-700 text-gray-300'
          : ollamaConnected 
            ? 'bg-green-900/50 text-green-300'
            : 'bg-red-900/50 text-red-300'
      }`}>
        {ollamaConnected === null ? (
          <>
            <RefreshCw className="h-4 w-4 animate-spin" />
            Testing Ollama connection...
          </>
        ) : ollamaConnected ? (
          <>
            <Wifi className="h-4 w-4" />
            Ollama connected
          </>
        ) : (
          <>
            <WifiOff className="h-4 w-4" />
            Ollama disconnected
          </>
        )}
      </div>
    );
  };

  const renderGenerationModeSelector = () => (
    <div className="bg-gray-800/50 rounded-xl p-6 space-y-4">
      <h3 className="text-xl font-bold text-gray-200 flex items-center gap-2">
        <Palette className="h-6 w-6 text-cyan-400" />
        Generation Mode
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          onClick={() => setGenerationMode('text-to-image')}
          className={`p-4 rounded-xl border-2 transition-all ${
            generationMode === 'text-to-image'
              ? 'border-purple-400 bg-purple-900/30 text-white'
              : 'border-gray-600 bg-gray-700/30 text-gray-300 hover:border-gray-500'
          }`}
        >
          <div className="flex items-center gap-3 mb-2">
            <Type className="h-6 w-6" />
            <span className="font-semibold">Text to Image</span>
          </div>
          <p className="text-sm opacity-80">Generate images from text descriptions</p>
        </button>
        
        <button
          onClick={() => setGenerationMode('image-to-image')}
          className={`p-4 rounded-xl border-2 transition-all ${
            generationMode === 'image-to-image'
              ? 'border-purple-400 bg-purple-900/30 text-white'
              : 'border-gray-600 bg-gray-700/30 text-gray-300 hover:border-gray-500'
          }`}
        >
          <div className="flex items-center gap-3 mb-2">
            <Image className="h-6 w-6" />
            <span className="font-semibold">Image to Image</span>
          </div>
          <p className="text-sm opacity-80">Transform uploaded images with AI styles</p>
        </button>
      </div>
    </div>
  );

  const renderTextPromptInput = () => {
    if (generationMode !== 'text-to-image') return null;
    
    return (
      <div className="bg-gray-800/50 rounded-xl p-6 space-y-4">
        <h3 className="text-xl font-bold text-gray-200 flex items-center gap-2">
          <Wand2 className="h-6 w-6 text-pink-400" />
          Text Prompt
        </h3>
        
        <div className="space-y-3">
          <textarea
            value={textPrompt}
            onChange={(e) => setTextPrompt(e.target.value)}
            placeholder="Describe what you want to generate... (e.g., 'A professional headshot of a person in business attire, studio lighting, modern background')"
            className="w-full h-32 p-4 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 resize-none focus:border-purple-400 focus:ring-2 focus:ring-purple-400 focus:ring-opacity-50"
          />
          <div className="flex justify-between items-center text-sm">
            <span className={`${textPrompt.length > 500 ? 'text-yellow-400' : 'text-gray-400'}`}>
              {textPrompt.length}/1000 characters
            </span>
            <button
              onClick={() => setTextPrompt('')}
              className="text-gray-400 hover:text-white transition-colors"
            >
              Clear
            </button>
          </div>
        </div>
        
        {userPreferences.showTutorial && (
          <div className="bg-blue-900/30 border border-blue-700 rounded-lg p-3">
            <p className="text-sm text-blue-200">
              <strong>Tip:</strong> Be specific about details like lighting, pose, clothing, and background for better results.
            </p>
          </div>
        )}
      </div>
    );
  };

  const renderContent = () => {
    switch (appState) {
      case 'generating':
        return (
          <GenerationStep 
            progress={generationProgress?.progress || 0}
            currentStep={generationProgress?.currentStep}
            currentImage={generationProgress?.currentImage}
            totalImages={generationProgress?.totalImages}
            currentStyle={generationProgress?.currentStyle}
          />
        );
      
      case 'results':
        return (
          <ResultsStep
            images={generatedImages}
            originalImage={previewImages[0] || ''}
            onStartOver={handleStartOver}
            onSaveToHistory={handleSaveToHistory}
          />
        );

      case 'history':
        return <HistoryStep onBack={() => setAppState('upload')} />;

      case 'settings':
        return (
          <div className="w-full max-w-4xl mx-auto p-4 md:p-8 space-y-8">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <Settings className="h-8 w-8 text-purple-400" />
                <h2 className="text-3xl font-bold text-gray-200">Settings & Storage</h2>
              </div>
              <button
                onClick={() => setAppState('upload')}
                className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                ← Back to Generator
              </button>
            </div>

            <StorageManagerComponent onImportComplete={() => {
              const newPreferences = StorageManager.getUserPreferences();
              const newSettings = StorageManager.getGenerationSettings();
              const newStyles = StorageManager.getSelectedStyles();
              
              setUserPreferences(newPreferences);
              setGenerationSettings(newSettings);
              setSelectedStyles(newStyles);
            }} />

            {/* User Preferences */}
            <div className="bg-gray-800 rounded-lg p-6 space-y-6">
              <h3 className="text-xl font-bold text-white">User Preferences</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Default Resolution
                  </label>
                  <select
                    value={userPreferences.defaultResolution}
                    onChange={(e) => setUserPreferences(prev => ({ ...prev, defaultResolution: e.target.value }))}
                    className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white"
                  >
                    <option value="1024x1024">1024x1024 (Standard)</option>
                    <option value="1536x1536">1536x1536 (High)</option>
                    <option value="2048x2048">2048x2048 (Ultra)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Language
                  </label>
                  <select
                    value={userPreferences.language}
                    onChange={(e) => setUserPreferences(prev => ({ ...prev, language: e.target.value }))}
                    className="w-full p-3 bg-gray-700 border border-gray-600 rounded-lg text-white"
                  >
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="de">German</option>
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    id="autoSave"
                    checked={userPreferences.autoSave}
                    onChange={(e) => setUserPreferences(prev => ({ ...prev, autoSave: e.target.checked }))}
                    className="w-5 h-5 text-purple-600 bg-gray-700 border-gray-600 rounded"
                  />
                  <label htmlFor="autoSave" className="text-gray-300">
                    Auto-save generated images to history
                  </label>
                </div>

                <div className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    id="showTutorial"
                    checked={userPreferences.showTutorial}
                    onChange={(e) => setUserPreferences(prev => ({ ...prev, showTutorial: e.target.checked }))}
                    className="w-5 h-5 text-purple-600 bg-gray-700 border-gray-600 rounded"
                  />
                  <label htmlFor="showTutorial" className="text-gray-300">
                    Show tutorial tips and hints
                  </label>
                </div>

                <div className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    id="darkMode"
                    checked={userPreferences.darkMode}
                    onChange={(e) => setUserPreferences(prev => ({ ...prev, darkMode: e.target.checked }))}
                    className="w-5 h-5 text-purple-600 bg-gray-700 border-gray-600 rounded"
                  />
                  <label htmlFor="darkMode" className="text-gray-300">
                    Dark mode (currently always enabled)
                  </label>
                </div>
              </div>
            </div>

            {/* API Configuration */}
            <div className="bg-gray-800 rounded-lg p-6 space-y-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Cloud className="h-6 w-6" />
                API Configuration
              </h3>
              
              <div className="grid grid-cols-1 gap-6">
                <div className="bg-gray-700 rounded-lg p-4">
                  <h4 className="font-semibold text-white mb-3">Environment Variables Required</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">REACT_APP_HUGGINGFACE_TOKEN</span>
                      <span className={`px-2 py-1 rounded text-xs ${
                        process.env.REACT_APP_HUGGINGFACE_TOKEN ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'
                      }`}>
                        {process.env.REACT_APP_HUGGINGFACE_TOKEN ? 'Set' : 'Missing'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">REACT_APP_STABILITY_API_KEY</span>
                      <span className={`px-2 py-1 rounded text-xs ${
                        process.env.REACT_APP_STABILITY_API_KEY ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'
                      }`}>
                        {process.env.REACT_APP_STABILITY_API_KEY ? 'Set' : 'Missing'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">REACT_APP_REPLICATE_API_TOKEN</span>
                      <span className={`px-2 py-1 rounded text-xs ${
                        process.env.REACT_APP_REPLICATE_API_TOKEN ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'
                      }`}>
                        {process.env.REACT_APP_REPLICATE_API_TOKEN ? 'Set' : 'Missing'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">REACT_APP_GEMINI_API_KEY</span>
                      <span className={`px-2 py-1 rounded text-xs ${
                        process.env.REACT_APP_GEMINI_API_KEY ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'
                      }`}>
                        {process.env.REACT_APP_GEMINI_API_KEY ? 'Set' : 'Missing'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="bg-gray-800 rounded-lg p-6">
              <h3 className="text-xl font-bold text-white mb-4">Quick Stats</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div className="bg-gray-700 rounded-lg p-4">
                  <div className="text-2xl font-bold text-purple-400">{StorageManager.getGeneratedImages().length}</div>
                  <div className="text-sm text-gray-300">Total Images</div>
                </div>
                <div className="bg-gray-700 rounded-lg p-4">
                  <div className="text-2xl font-bold text-cyan-400">{StorageManager.getFavoriteStyles().length}</div>
                  <div className="text-sm text-gray-300">Favorite Styles</div>
                </div>
                <div className="bg-gray-700 rounded-lg p-4">
                  <div className="text-2xl font-bold text-green-400">{StorageManager.getRecentPrompts().length}</div>
                  <div className="text-sm text-gray-300">Recent Prompts</div>
                </div>
                <div className="bg-gray-700 rounded-lg p-4">
                  <div className="text-2xl font-bold text-yellow-400">{userPreferences.selectedProvider}</div>
                  <div className="text-sm text-gray-300">Active Provider</div>
                </div>
              </div>
            </div>
          </div>
        );
      
      case 'upload':
      default:
        return (
          <div className="w-full max-w-6xl mx-auto p-4 md:p-8 space-y-8">
            {/* Generation Mode Selector */}
            {renderGenerationModeSelector()}

            {/* Text Prompt Input (for text-to-image mode) */}
            {renderTextPromptInput()}

            {/* File Upload Section (for image-to-image mode or when no text prompt) */}
            {(generationMode === 'image-to-image' || !textPrompt.trim()) && (
              <div>
                <h2 className="text-3xl font-bold mb-6 text-gray-200 flex items-center gap-3">
                  <Upload className="h-8 w-8 text-purple-400" />
                  {generationMode === 'text-to-image' ? 'Optional: Upload Reference Images' : '1. Upload Your Photos'}
                </h2>
                
                <div
                  className="relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-300 border-gray-600 hover:border-purple-400 bg-gray-800/30 hover:bg-gray-800/50"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={(e) => handleFileChange(e.target.files)}
                    accept="image/jpeg,image/png,image/heic,image/webp"
                    multiple={generationSettings.batchMode}
                    className="hidden"
                  />
                  
                  {previewImages.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {previewImages.map((preview, index) => (
                        <div key={index} className="relative">
                          <img
                            src={preview}
                            alt={`Preview ${index + 1}`}
                            className="w-full h-48 object-cover rounded-lg"
                          />
                          <div className="absolute top-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-sm">
                            {index + 1}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center text-gray-400">
                      <Upload className="h-16 w-16 mb-4 text-purple-400" />
                      <p className="font-semibold text-lg mb-2">
                        {generationMode === 'text-to-image' 
                          ? 'Drop reference photos here (optional)' 
                          : generationSettings.batchMode 
                            ? 'Drop multiple photos here' 
                            : 'Drop your photo here'
                        }
                      </p>
                      <p className="text-sm">or click to browse</p>
                      <p className="text-xs mt-2 text-gray-500">
                        Supports JPEG, PNG, HEIC, WEBP (max 10MB)
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Model Selection with Connection Status */}
            <div className="space-y-4">
              <ModelSelector
                selectedProvider={userPreferences.selectedProvider}
                selectedModel={userPreferences.selectedModel}
                onProviderChange={handleProviderChange}
                onModelChange={handleModelChange}
              />
              
              {renderConnectionStatus()}
            </div>

            {/* Style Mixing - Always show for both modes */}
            <StyleMixer
              selectedStyles={selectedStyles}
              onStyleChange={setSelectedStyles}
            />

            {/* Advanced Options */}
            <AdvancedOptions
              background={generationSettings.background}
              setBackground={(bg) => handleSettingChange('background', bg)}
              resolution={generationSettings.resolution}
              setResolution={(res) => handleSettingChange('resolution', res)}
              batchMode={generationSettings.batchMode}
              setBatchMode={(batch) => handleSettingChange('batchMode', batch)}
            />

            {/* Generation Controls */}
            <div className="bg-gray-800/50 rounded-xl p-6 space-y-4">
              <h3 className="text-xl font-bold text-gray-200 flex items-center gap-2">
                <Zap className="h-6 w-6 text-yellow-400" />
                Generate Your {generationMode === 'text-to-image' ? 'Images' : 'Portraits'}
              </h3>

              <div className="flex items-start space-x-3">
                <input
                  id="consent"
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="h-5 w-5 mt-1 rounded border-gray-500 text-purple-600 focus:ring-purple-500 bg-gray-700"
                />
                <label htmlFor="consent" className="text-sm text-gray-300 leading-relaxed">
                  I understand that {generationMode === 'text-to-image' ? 'text prompts' : 'uploaded images'} will be processed by the selected AI model provider. 
                  {generationMode === 'image-to-image' && ' Images are used solely for portrait generation and are handled according to privacy policies.'}
                  {userPreferences.selectedProvider === 'ollama' && (
                    <span className="block mt-1 text-green-400 font-medium">
                      ✓ Using local Ollama model for {generationMode === 'text-to-image' ? 'prompt enhancement' : 'image analysis'} and cloud services for generation
                    </span>
                  )}
                  {userPreferences.selectedProvider !== 'ollama' && (
                    <span className="block mt-1 text-yellow-400 font-medium">
                      ⚠ Data will be sent to external AI service for processing
                    </span>
                  )}
                </label>
              </div>

              {/* Warning for missing API keys */}
              {userPreferences.selectedProvider === 'huggingface' && !process.env.REACT_APP_HUGGINGFACE_TOKEN && (
                <div className="bg-yellow-900/50 border border-yellow-700 rounded-lg p-3 flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-yellow-400 mt-0.5 flex-shrink-0" />
                  <div className="text-yellow-300 text-sm">
                    <strong>API Key Missing:</strong> Set REACT_APP_HUGGINGFACE_TOKEN environment variable to use Hugging Face.
                  </div>
                </div>
              )}

              {userPreferences.selectedProvider === 'stability' && !process.env.REACT_APP_STABILITY_API_KEY && (
                <div className="bg-yellow-900/50 border border-yellow-700 rounded-lg p-3 flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-yellow-400 mt-0.5 flex-shrink-0" />
                  <div className="text-yellow-300 text-sm">
                    <strong>API Key Missing:</strong> Set REACT_APP_STABILITY_API_KEY environment variable to use Stability AI.
                  </div>
                </div>
              )}

              {userPreferences.selectedProvider === 'replicate' && !process.env.REACT_APP_REPLICATE_API_TOKEN && (
                <div className="bg-yellow-900/50 border border-yellow-700 rounded-lg p-3 flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-yellow-400 mt-0.5 flex-shrink-0" />
                  <div className="text-yellow-300 text-sm">
                    <strong>API Key Missing:</strong> Set REACT_APP_REPLICATE_API_TOKEN environment variable to use Replicate.
                  </div>
                </div>
              )}

              {userPreferences.selectedProvider === 'gemini' && !process.env.REACT_APP_GEMINI_API_KEY && (
                <div className="bg-yellow-900/50 border border-yellow-700 rounded-lg p-3 flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-yellow-400 mt-0.5 flex-shrink-0" />
                  <div className="text-yellow-300 text-sm">
                    <strong>API Key Missing:</strong> Set REACT_APP_GEMINI_API_KEY environment variable to use Google Gemini.
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={handleGenerate}
                  disabled={getGenerateButtonDisabled()}
                  className="flex-1 flex items-center justify-center gap-3 py-4 px-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold rounded-xl disabled:from-gray-600 disabled:to-gray-600 disabled:cursor-not-allowed hover:from-purple-700 hover:to-pink-700 transition-all duration-300 transform hover:scale-105 disabled:hover:scale-100"
                >
                  <Sparkles className="h-6 w-6" />
                  {getGenerateButtonText()}
                </button>

                {/* Generation Summary */}
                <div className="bg-gray-700 rounded-xl p-4 min-w-fit">
                  <div className="text-sm text-gray-300 space-y-1">
                    <div>Mode: {generationMode === 'text-to-image' ? 'Text → Image' : 'Image → Image'}</div>
                    {generationMode === 'image-to-image' && <div>Images: {uploadedFiles.length}</div>}
                    <div>Styles: {selectedStyles.length || 1}</div>
                    <div>Provider: {userPreferences.selectedProvider}</div>
                    <div>Model: {userPreferences.selectedModel}</div>
                    <div className="font-semibold text-cyan-400">
                      Total: {generationMode === 'text-to-image' 
                        ? (selectedStyles.length || 1)
                        : (uploadedFiles.length * selectedStyles.length)
                      } generations
                    </div>
                  </div>
                </div>
              </div>

              {/* Generation tips */}
              {userPreferences.showTutorial && (
                <div className="bg-blue-900/30 border border-blue-700 rounded-lg p-4">
                  <h4 className="font-semibold text-blue-300 mb-2">💡 Tips for better results:</h4>
                  <ul className="text-sm text-blue-200 space-y-1">
                    {generationMode === 'text-to-image' ? (
                      <>
                        <li>• Be specific about details like lighting, pose, and composition</li>
                        <li>• Include style keywords like "cinematic", "professional", or "artistic"</li>
                        <li>• Mention camera settings for photo-realistic results</li>
                      </>
                    ) : (
                      <>
                        <li>• Use high-quality, well-lit photos for best results</li>
                        <li>• Try different style combinations to find your perfect look</li>
                        <li>• Face-forward photos work better than profile shots</li>
                      </>
                    )}
                    <li>• Ollama keeps everything local and private</li>
                    <li>• Cloud providers offer faster generation but require API keys</li>
                  </ul>
                </div>
              )}
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900/20 to-gray-900 text-white">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='0.05'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
          opacity: 0.3,
        }}
      ></div>

      <main className="relative container mx-auto px-4 py-8">
        <Header />

        {/* Navigation */}
        <nav className="flex justify-center mb-8">
          <div className="flex bg-gray-800/50 rounded-full p-2 backdrop-blur-sm">
            <button
              onClick={() => setAppState('upload')}
              className={`px-6 py-3 rounded-full font-medium transition-all ${
                appState === 'upload' || appState === 'generating' || appState === 'results'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Generator
            </button>
            <button
              onClick={() => setAppState('history')}
              className={`px-6 py-3 rounded-full font-medium transition-all ${
                appState === 'history'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <History className="h-4 w-4 inline mr-2" />
              History
            </button>
            <button
              onClick={() => setAppState('settings')}
              className={`px-6 py-3 rounded-full font-medium transition-all ${
                appState === 'settings'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Settings className="h-4 w-4 inline mr-2" />
              Settings
            </button>
          </div>
        </nav>

        {error && (
          <div className="max-w-4xl mx-auto mb-6 p-4 bg-red-900/50 border border-red-700 text-red-300 rounded-xl backdrop-blur-sm">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium">{error}</p>
                {userPreferences.selectedProvider === 'ollama' && !ollamaConnected && (
                  <p className="text-sm mt-1 text-red-200">
                    Make sure Ollama is installed and running: <code className="bg-red-800/50 px-1 rounded">ollama serve</code>
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="mt-8">
          {renderContent()}
        </div>
      </main>

      <footer className="relative text-center py-8 text-gray-400 text-sm border-t border-gray-800/50 backdrop-blur-sm">
        <div className="space-y-2">
          <p className="flex items-center justify-center gap-2">
            <Globe className="h-4 w-4" />
            Powered by Multiple AI Providers - Ollama, Google Gemini, Hugging Face, Stability AI & Replicate
          </p>
          <p>&copy; 2024 CinemaPortrait AI. Advanced AI Image Generation with Local & Cloud Options.</p>
          <div className="flex justify-center gap-6 mt-4">
            <button className="text-gray-500 hover:text-purple-400 transition-colors">
              Privacy Policy
            </button>
            <button className="text-gray-500 hover:text-purple-400 transition-colors">
              Terms of Service
            </button>
            <button className="text-gray-500 hover:text-purple-400 transition-colors">
              API Documentation
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;