// components/GenerationStep.tsx
import React from 'react';
import { Sparkles, Image, Brain, Palette, Zap } from 'lucide-react';

interface GenerationStepProps {
  progress: number;
  currentStep?: string;
  currentImage?: number;
  totalImages?: number;
  currentStyle?: string;
}

const GenerationStep: React.FC<GenerationStepProps> = ({
  progress,
  currentStep = 'Processing...',
  currentImage = 1,
  totalImages = 1,
  currentStyle = ''
}) => {
  const getStepIcon = (step: string) => {
    if (step.includes('Analyzing')) return Brain;
    if (step.includes('prompt') || step.includes('enhanced')) return Sparkles;
    if (step.includes('Generating')) return Image;
    return Zap;
  };

  const StepIcon = getStepIcon(currentStep);

  const steps = [
    { name: 'Upload', completed: true },
    { name: 'Analyze', completed: currentStep !== 'Analyzing image...' || progress > 10 },
    { name: 'Enhance', completed: !currentStep.includes('prompt') || progress > 40 },
    { name: 'Generate', completed: progress === 100 },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto p-4 md:p-8">
      <div className="text-center mb-12">
        <div className="flex items-center justify-center gap-3 mb-4">
          <Sparkles className="h-10 w-10 text-purple-400 animate-pulse" />
          <h2 className="text-4xl font-bold text-gray-200">
            Creating Your Cinematic Portraits
          </h2>
        </div>
        <p className="text-gray-400 text-lg">
          Processing {currentImage} of {totalImages} images using advanced AI models
        </p>
      </div>

      {/* Progress Steps */}
      <div className="flex justify-center mb-12">
        <div className="flex items-center space-x-8">
          {steps.map((step, index) => (
            <div key={step.name} className="flex flex-col items-center">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center border-2 transition-all duration-500 ${
                step.completed 
                  ? 'bg-purple-600 border-purple-600 text-white' 
                  : 'border-gray-500 text-gray-400'
              }`}>
                {index + 1}
              </div>
              <span className={`mt-2 text-sm font-medium ${
                step.completed ? 'text-purple-400' : 'text-gray-500'
              }`}>
                {step.name}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Progress Section */}
      <div className="bg-gray-800/50 rounded-2xl p-8 mb-8 backdrop-blur-sm">
        <div className="flex items-center justify-center gap-4 mb-6">
          <StepIcon className="h-8 w-8 text-cyan-400 animate-pulse" />
          <h3 className="text-2xl font-bold text-white">
            {currentStep}
          </h3>
        </div>

        {/* Progress Bar */}
        <div className="relative mb-6">
          <div className="w-full bg-gray-700 rounded-full h-4 overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-500 rounded-full transition-all duration-1000 ease-out relative"
              style={{ width: `${Math.max(5, progress)}%` }}
            >
              <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
            </div>
          </div>
          <div className="flex justify-between text-sm text-gray-400 mt-2">
            <span>0%</span>
            <span className="font-bold text-white">{Math.round(progress)}%</span>
            <span>100%</span>
          </div>
        </div>

        {/* Current Status */}
        <div className="text-center space-y-3">
          {currentStyle && (
            <div className="bg-gray-700/50 rounded-lg p-4">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Palette className="h-5 w-5 text-pink-400" />
                <span className="text-gray-300">Current Style:</span>
              </div>
              <span className="text-lg font-semibold text-pink-300">
                {currentStyle}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <div className="bg-gray-700/30 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-purple-400">
                {currentImage}
              </div>
              <div className="text-sm text-gray-400">Current Image</div>
            </div>
            <div className="bg-gray-700/30 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-cyan-400">
                {totalImages}
              </div>
              <div className="text-sm text-gray-400">Total Images</div>
            </div>
            <div className="bg-gray-700/30 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-green-400">
                {Math.round(progress)}%
              </div>
              <div className="text-sm text-gray-400">Complete</div>
            </div>
          </div>
        </div>
      </div>

      {/* Processing Steps Info */}
      <div className="bg-blue-900/30 border border-blue-700 rounded-lg p-4">
        <h4 className="font-semibold text-blue-300 mb-3 flex items-center gap-2">
          <Brain className="h-5 w-5" />
          What's happening behind the scenes?
        </h4>
        <div className="space-y-2 text-sm text-blue-200">
          <div className="flex items-start gap-2">
            <span className="text-blue-400 font-mono">1.</span>
            <span>Ollama analyzes your image locally to understand facial features and composition</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-blue-400 font-mono">2.</span>
            <span>AI creates an enhanced prompt with professional photography terms</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-blue-400 font-mono">3.</span>
            <span>Cloud service generates your cinematic portrait using the enhanced prompt</span>
          </div>
        </div>
      </div>

      {/* Fun loading messages */}
      <div className="text-center mt-8">
        <div className="text-gray-400 text-lg animate-pulse">
          {getLoadingMessage(progress)}
        </div>
      </div>
    </div>
  );

  function getLoadingMessage(progress: number): string {
    if (progress < 20) return "Initializing AI models...";
    if (progress < 40) return "Analyzing facial features and composition...";
    if (progress < 60) return "Creating enhanced cinematic prompt...";
    if (progress < 80) return "Generating portrait with professional lighting...";
    if (progress < 95) return "Adding final artistic touches...";
    return "Almost ready!";
  }
};

export default GenerationStep;