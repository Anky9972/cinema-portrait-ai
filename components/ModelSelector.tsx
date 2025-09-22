import React from "react";
import { MODEL_PROVIDERS } from "../constants";

const ModelSelector: React.FC<{
  selectedProvider: string;
  selectedModel: string;
  onProviderChange: (provider: string) => void;
  onModelChange: (model: string) => void;
}> = ({ selectedProvider, selectedModel, onProviderChange, onModelChange }) => {
  const provider = MODEL_PROVIDERS.find((p) => p.id === selectedProvider);

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-200">AI Model Selection</h3>

      {/* Providers grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {MODEL_PROVIDERS.map((prov) => (
          <div
            key={prov.id}
            className={`p-4 border rounded-lg cursor-pointer transition-all duration-300 ${
              selectedProvider === prov.id
                ? "border-purple-500 bg-purple-900/30 shadow-lg"
                : "border-gray-600 bg-gray-800/50 hover:bg-gray-700/70"
            }`}
            onClick={() => onProviderChange(prov.id)}
          >
            <div className="flex items-center gap-2 mb-2">
              {/* ✅ render icon component properly */}
              {prov.icon && <prov.icon className="w-5 h-5 text-purple-400" />}
              <h4 className="font-semibold text-white">{prov.name}</h4>
            </div>
            <p className="text-sm text-gray-400">{prov.description}</p>
          </div>
        ))}
      </div>

      {/* Model dropdown */}
      {provider && (
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-300">
            Select Model
          </label>
          <select
            value={selectedModel}
            onChange={(e) => onModelChange(e.target.value)}
            className="w-full p-3 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          >
            {provider.models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
};

export default ModelSelector;
