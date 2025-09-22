// components/TroubleshootingGuide.tsx
import React, { useState } from 'react';
import { AlertCircle, CheckCircle, ExternalLink, Terminal, Key, Globe, Cpu, RefreshCw } from 'lucide-react';

interface TroubleshootingItem {
  id: string;
  title: string;
  problem: string;
  solution: string[];
  type: 'error' | 'warning' | 'info';
  provider?: string;
}

const troubleshootingItems: TroubleshootingItem[] = [
  {
    id: 'ollama-404',
    title: 'Ollama API 404 Error',
    problem: 'Getting "404 Not Found" when trying to use Ollama',
    solution: [
      'Install Ollama from https://ollama.ai',
      'Start Ollama service: `ollama serve`',
      'Pull required models: `ollama pull bakllava` and `ollama pull llama3.1`',
      'Verify it\'s running on http://localhost:11434',
      'Check firewall settings aren\'t blocking the port'
    ],
    type: 'error',
    provider: 'ollama'
  },
  {
    id: 'empty-images',
    title: 'Empty Image Sources',
    problem: 'Seeing "empty src attribute" warnings or broken images',
    solution: [
      'This occurs when image generation fails',
      'Check your API keys are set correctly',
      'Try switching to a different provider',
      'Verify your internet connection for cloud services',
      'Check browser console for specific error messages'
    ],
    type: 'warning'
  },
  {
    id: 'api-keys',
    title: 'Missing API Keys',
    problem: 'Cloud providers not working due to missing API keys',
    solution: [
      'Set environment variables in your .env file:',
      'REACT_APP_HUGGINGFACE_TOKEN=your_token_here',
      'REACT_APP_STABILITY_API_KEY=your_key_here',
      'REACT_APP_REPLICATE_API_TOKEN=your_token_here',
      'REACT_APP_GEMINI_API_KEY=your_key_here',
      'Restart your development server after adding keys'
    ],
    type: 'error'
  },
  {
    id: 'slow-generation',
    title: 'Slow Image Generation',
    problem: 'Generation taking too long or timing out',
    solution: [
      'Ollama: Ensure you have sufficient RAM (8GB+ recommended)',
      'Cloud services: Check your API rate limits',
      'Try reducing image resolution in settings',
      'Use fewer styles in batch generation',
      'Check your internet connection speed'
    ],
    type: 'warning'
  },
  {
    id: 'image-quality',
    title: 'Poor Image Quality',
    problem: 'Generated images don\'t look good or realistic',
    solution: [
      'Use high-quality, well-lit source images',
      'Try different style combinations',
      'Experiment with different AI models',
      'Adjust the style intensity settings',
      'Use appropriate resolution settings for your needs'
    ],
    type: 'info'
  },
  {
    id: 'cors-errors',
    title: 'CORS or Network Errors',
    problem: 'Getting network or cross-origin errors',
    solution: [
      'Ensure Ollama is configured to accept requests from your domain',
      'For development, Ollama should accept localhost connections',
      'Check if your browser is blocking requests',
      'Verify firewall and antivirus settings',
      'Try accessing Ollama directly at http://localhost:11434'
    ],
    type: 'error',
    provider: 'ollama'
  }
];

const TroubleshootingGuide: React.FC = () => {
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [filterProvider, setFilterProvider] = useState<string>('all');

  const filteredItems = troubleshootingItems.filter(item => 
    filterProvider === 'all' || item.provider === filterProvider || !item.provider
  );

  const getIconForType = (type: string) => {
    switch (type) {
      case 'error': return AlertCircle;
      case 'warning': return AlertCircle;
      case 'info': return CheckCircle;
      default: return AlertCircle;
    }
  };

  const getColorForType = (type: string) => {
    switch (type) {
      case 'error': return 'text-red-400 bg-red-900/20 border-red-700';
      case 'warning': return 'text-yellow-400 bg-yellow-900/20 border-yellow-700';
      case 'info': return 'text-blue-400 bg-blue-900/20 border-blue-700';
      default: return 'text-gray-400 bg-gray-900/20 border-gray-700';
    }
  };

  return (
    <div className="bg-gray-800 rounded-lg p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold text-white flex items-center gap-2">
          <AlertCircle className="h-6 w-6 text-yellow-400" />
          Troubleshooting Guide
        </h3>
        
        <select
          value={filterProvider}
          onChange={(e) => setFilterProvider(e.target.value)}
          className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm"
        >
          <option value="all">All Issues</option>
          <option value="ollama">Ollama Only</option>
          <option value="">Cloud Services</option>
        </select>
      </div>

      <div className="space-y-4">
        {filteredItems.map((item) => {
          const Icon = getIconForType(item.type);
          const isExpanded = expandedItem === item.id;
          
          return (
            <div
              key={item.id}
              className={`border rounded-lg p-4 transition-all cursor-pointer ${getColorForType(item.type)}`}
              onClick={() => setExpandedItem(isExpanded ? null : item.id)}
            >
              <div className="flex items-start gap-3">
                <Icon className="h-5 w-5 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-white">{item.title}</h4>
                    <div className="flex items-center gap-2">
                      {item.provider && (
                        <span className="text-xs px-2 py-1 bg-gray-700 text-gray-300 rounded">
                          {item.provider}
                        </span>
                      )}
                      <span className="text-sm">
                        {isExpanded ? '−' : '+'}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm mt-1 opacity-80">{item.problem}</p>
                  
                  {isExpanded && (
                    <div className="mt-4 space-y-3">
                      <h5 className="font-medium text-white">Solution Steps:</h5>
                      <ol className="space-y-2">
                        {item.solution.map((step, index) => (
                          <li key={index} className="flex items-start gap-2 text-sm">
                            <span className="flex-shrink-0 w-5 h-5 bg-gray-700 text-white rounded-full flex items-center justify-center text-xs font-bold">
                              {index + 1}
                            </span>
                            <span className={step.startsWith('`') ? 'font-mono bg-gray-700 px-2 py-1 rounded' : ''}>
                              {step}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="border-t border-gray-700 pt-6">
        <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
          <Terminal className="h-5 w-5" />
          Quick Actions
        </h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gray-700/50 rounded-lg p-4">
            <h5 className="font-medium text-white mb-2 flex items-center gap-2">
              <Cpu className="h-4 w-4" />
              Test Ollama Connection
            </h5>
            <p className="text-sm text-gray-300 mb-3">
              Check if Ollama is running and accessible
            </p>
            <button
              onClick={() => {
                window.open('http://localhost:11434', '_blank');
              }}
              className="flex items-center gap-2 px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm"
            >
              <ExternalLink className="h-4 w-4" />
              Open Ollama
            </button>
          </div>
          
          <div className="bg-gray-700/50 rounded-lg p-4">
            <h5 className="font-medium text-white mb-2 flex items-center gap-2">
              <Key className="h-4 w-4" />
              API Key Status
            </h5>
            <p className="text-sm text-gray-300 mb-3">
              Check which API keys are configured
            </p>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span>HuggingFace:</span>
                <span className={process.env.REACT_APP_HUGGINGFACE_TOKEN ? 'text-green-400' : 'text-red-400'}>
                  {process.env.REACT_APP_HUGGINGFACE_TOKEN ? 'Set' : 'Missing'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Stability:</span>
                <span className={process.env.REACT_APP_STABILITY_API_KEY ? 'text-green-400' : 'text-red-400'}>
                  {process.env.REACT_APP_STABILITY_API_KEY ? 'Set' : 'Missing'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Replicate:</span>
                <span className={process.env.REACT_APP_REPLICATE_API_TOKEN ? 'text-green-400' : 'text-red-400'}>
                  {process.env.REACT_APP_REPLICATE_API_TOKEN ? 'Set' : 'Missing'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Gemini:</span>
                <span className={process.env.REACT_APP_GEMINI_API_KEY ? 'text-green-400' : 'text-red-400'}>
                  {process.env.REACT_APP_GEMINI_API_KEY ? 'Set' : 'Missing'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Help Links */}
      <div className="border-t border-gray-700 pt-4">
        <h4 className="font-semibold text-white mb-3 flex items-center gap-2">
          <Globe className="h-5 w-5" />
          Additional Resources
        </h4>
        <div className="flex flex-wrap gap-4">
          <a
            href="https://ollama.ai"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-purple-400 hover:text-purple-300"
          >
            <ExternalLink className="h-4 w-4" />
            Ollama Documentation
          </a>
          <a
            href="https://huggingface.co/docs/api-inference/index"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-purple-400 hover:text-purple-300"
          >
            <ExternalLink className="h-4 w-4" />
            HuggingFace API
          </a>
          <a
            href="https://platform.stability.ai/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-purple-400 hover:text-purple-300"
          >
            <ExternalLink className="h-4 w-4" />
            Stability AI Docs
          </a>
        </div>
      </div>
    </div>
  );
};

export default TroubleshootingGuide;