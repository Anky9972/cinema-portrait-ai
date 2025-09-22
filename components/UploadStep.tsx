
import React, { useState, useCallback, useRef } from 'react';
import type { Prompt } from '../types';
import { PROMPTS } from '../constants';
import { SparklesIcon, UploadIcon } from './IconComponents';

interface UploadStepProps {
  onGenerate: (file: File, prompts: Prompt[]) => void;
  isLoading: boolean;
}

const UploadStep: React.FC<UploadStepProps> = ({ onGenerate, isLoading }) => {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedPrompts, setSelectedPrompts] = useState<Prompt[]>([]);
  const [consentChecked, setConsentChecked] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (file: File | null) => {
    if (file && ['image/jpeg', 'image/png', 'image/heic', 'image/webp'].includes(file.type)) {
      setUploadedFile(file);
      setImagePreview(URL.createObjectURL(file));
    } else {
      alert('Please upload a valid image file (JPEG, PNG, HEIC, WEBP).');
    }
  };

  const onDragEnter = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const onDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  }, []);

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFileChange(e.target.files[0]);
    }
  };

  const handlePromptToggle = (prompt: Prompt) => {
    setSelectedPrompts(prev =>
      prev.some(p => p.id === prompt.id)
        ? prev.filter(p => p.id !== prompt.id)
        : [...prev, prompt]
    );
  };

  const handleGenerateClick = () => {
    if (uploadedFile && selectedPrompts.length > 0 && consentChecked) {
      onGenerate(uploadedFile, selectedPrompts);
    }
  };

  const isGenerateDisabled = !uploadedFile || selectedPrompts.length === 0 || !consentChecked || isLoading;

  return (
    <div className="w-full max-w-4xl mx-auto p-4 md:p-8 space-y-8">
      {/* Step 1: Upload Image */}
      <div>
        <h2 className="text-2xl font-bold mb-4 text-gray-200">1. Upload Your Photo</h2>
        <div
          className={`relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors duration-300 ${isDragging ? 'border-purple-500 bg-gray-800' : 'border-gray-600 hover:border-purple-400'}`}
          onDragEnter={onDragEnter}
          onDragLeave={onDragLeave}
          onDragOver={onDragOver}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input type="file" ref={fileInputRef} onChange={onFileInputChange} accept="image/jpeg,image/png,image/heic,image/webp" className="hidden" />
          {imagePreview ? (
            <img src={imagePreview} alt="Uploaded preview" className="mx-auto max-h-64 rounded-lg object-contain" />
          ) : (
            <div className="flex flex-col items-center text-gray-400">
              <UploadIcon className="h-12 w-12 mb-2" />
              <p className="font-semibold">Drag & drop your photo here</p>
              <p className="text-sm">or click to browse</p>
            </div>
          )}
        </div>
      </div>

      {/* Step 2: Choose Prompts */}
      <div>
        <h2 className="text-2xl font-bold mb-4 text-gray-200">2. Select Cinematic Styles</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PROMPTS.map(prompt => (
            <div key={prompt.id} className={`p-4 border rounded-lg cursor-pointer transition-all duration-300 ${selectedPrompts.some(p => p.id === prompt.id) ? 'border-purple-500 bg-gray-800 shadow-lg scale-105' : 'border-gray-700 bg-gray-800/50 hover:bg-gray-700/70'}`} onClick={() => handlePromptToggle(prompt)}>
              <h3 className="font-bold text-lg text-white">{prompt.title}</h3>
              <p className="text-sm text-gray-400 mt-1">{prompt.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Step 3: Consent and Generate */}
      <div>
        <h2 className="text-2xl font-bold mb-4 text-gray-200">3. Acknowledge & Generate</h2>
        <div className="bg-gray-800 p-4 rounded-lg space-y-4">
          <div className="flex items-start">
            <input
              id="consent"
              type="checkbox"
              checked={consentChecked}
              onChange={e => setConsentChecked(e.target.checked)}
              className="h-5 w-5 mt-1 rounded border-gray-500 text-purple-600 focus:ring-purple-500 bg-gray-700"
            />
            <label htmlFor="consent" className="ml-3 text-sm text-gray-300">
              I understand that the uploaded image will be sent to a third-party API (Google Gemini) for processing. The image is used solely to generate portraits and is handled according to the privacy policy.
            </label>
          </div>
          <button
            onClick={handleGenerateClick}
            disabled={isGenerateDisabled}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-purple-600 text-white font-bold rounded-lg disabled:bg-gray-600 disabled:cursor-not-allowed hover:bg-purple-700 transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-purple-500"
          >
            <SparklesIcon className="h-5 w-5" />
            {isLoading ? 'Generating...' : `Generate ${selectedPrompts.length > 0 ? selectedPrompts.length : ''} Portrait${selectedPrompts.length !== 1 ? 's' : ''}`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UploadStep;
