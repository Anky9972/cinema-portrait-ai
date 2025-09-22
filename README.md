# CinemaPortrait AI 🎬✨

*Advanced Cinematic Portrait Generation with Multiple AI Providers*

Transform your ordinary photos into stunning cinematic portraits using the power of AI. CinemaPortrait AI supports multiple AI providers including local Ollama models, Google Gemini, and OpenAI DALL-E, giving you flexibility and control over your image generation process.

## 🌟 Features

### Multi-Provider AI Support
- **Ollama (Local)** - Run models locally for privacy and speed
  - LLaVA 13B/7B models
  - BakLLaVA for enhanced vision capabilities
  - Complete privacy - images never leave your device
- **Google Gemini** - High-quality cloud-based generation
  - Gemini 2.0 Flash (Experimental)
  - Gemini 1.5 Pro (Production)
- **OpenAI DALL-E** - Advanced AI image generation
  - DALL-E 3 support

### Style Mixing Studio
- **6 Preset Styles**: Film Noir, Cyberpunk, Golden Hour, Corporate, Vintage, Oil Painting
- **Custom Intensity Control**: Adjust style strength from 0-100%
- **Category Filtering**: Cinematic, Artistic, Professional, Vintage, Modern
- **Multi-Style Application**: Apply multiple styles to single images

### Advanced Generation Options
- **Batch Processing**: Process multiple images simultaneously
- **Resolution Control**: 1024x1024, 1536x1536, 2048x2048, up to 4096x4096
- **Background Customization**: 10+ preset backgrounds
- **Real-time Progress**: Live generation progress with animated UI

### Smart Storage & History
- **Local Storage**: All settings and history saved locally
- **Image History**: Track all generated images with metadata
- **Export/Import**: Backup and restore your data
- **Favorites System**: Mark and organize favorite styles

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ installed
- For local generation: Ollama installed and running
- For cloud generation: API keys for Gemini/OpenAI

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/cinemaportrait-ai.git
   cd cinemaportrait-ai
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables** (optional for cloud providers)
   ```bash
   # Create .env file
   REACT_APP_GEMINI_API_KEY=your_gemini_api_key_here
   REACT_APP_OPENAI_API_KEY=your_openai_api_key_here
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to `http://localhost:5173`

### Setting Up Ollama (For Local Generation)

1. **Install Ollama**
   - Download from [ollama.ai](https://ollama.ai)
   - Install and start the service

2. **Pull vision models**
   ```bash
   ollama pull llava:13b    # High-quality model (7GB)
   ollama pull llava:7b     # Faster model (4GB)
   ollama pull bakllava     # Enhanced vision (8GB)
   ```

3. **Verify installation**
   ```bash
   ollama list              # Should show your models
   curl http://localhost:11434/api/tags  # API check
   ```

## 📖 How to Use

### Step 1: Upload Your Photos
- **Single Image**: Drop one photo for focused editing
- **Batch Mode**: Enable batch processing for multiple images
- **Supported Formats**: JPEG, PNG, HEIC, WEBP
- **File Size**: Up to 10MB per image recommended

### Step 2: Select AI Provider & Model
- **Local (Ollama)**: Best for privacy, requires local setup
- **Cloud (Gemini)**: Fast and high-quality, requires API key
- **OpenAI**: Premium quality, requires API key

### Step 3: Choose Your Style
- Browse 6 preset styles across different categories
- Adjust intensity sliders for each selected style
- Mix multiple styles for unique results
- Preview style descriptions and categories

### Step 4: Configure Advanced Options
- **Background**: Choose from 10 preset environments
- **Resolution**: Select output quality (higher = slower)
- **Batch Mode**: Process multiple images at once

### Step 5: Generate & Review
- Review your selections in the generation summary
- Accept privacy consent for cloud providers
- Monitor real-time generation progress
- Download or save results to history

## 🔧 Logic Flow & Architecture

### Application State Flow
```
Upload → Provider Selection → Style Selection → Options → Generation → Results
   ↓
Settings ←→ History ←→ Storage Management
```

### Generation Pipeline
1. **Input Validation**
   - File type verification
   - Size and format checks
   - Provider availability validation

2. **Prompt Engineering**
   ```typescript
   combinedPrompt = `${style.prompt}, intensity: ${style.intensity}%, 
                    background: ${generationSettings.background}, 
                    resolution: ${generationSettings.resolution}`
   ```

3. **Service Selection**
   - Ollama: Local API calls to http://localhost:11434
   - Gemini: Google AI API with vision models
   - OpenAI: DALL-E 3 API integration

4. **Batch Processing**
   - Sequential generation for stability
   - Progress tracking per image/style combination
   - Error handling and retry logic

5. **Result Processing**
   - Image URL generation
   - Metadata attachment
   - History storage
   - UI updates

### Data Storage Strategy
```
LocalStorage Structure:
├── user_preferences      # Provider, model, UI settings
├── generation_settings   # Resolution, batch mode, background  
├── selected_styles      # Active style presets with intensity
├── generated_images     # Full history with metadata
├── favorite_styles      # User-marked favorite combinations
└── recent_prompts       # Prompt history for reuse
```

## ⚠️ Common Mistakes & Troubleshooting

### Ollama Issues

**Problem**: "Generation failed - Ollama not available"
```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# If not running, start Ollama
ollama serve

# Verify models are installed
ollama list
```

**Problem**: "Model not found"
```bash
# Pull the required model
ollama pull llava:13b

# Check model name matches exactly
ollama list | grep llava
```

**Problem**: Slow generation with Ollama
- **Solution**: Use smaller models (llava:7b instead of llava:13b)
- **Hardware**: Ensure sufficient RAM (8GB+ recommended)
- **GPU**: Enable GPU acceleration if available

### Cloud Provider Issues

**Problem**: "Gemini API key not found"
- **Solution**: Create `.env` file with `REACT_APP_GEMINI_API_KEY=your_key`
- **Alternative**: Set API key through settings panel
- **Verification**: Check Google AI Studio for valid key

**Problem**: "Rate limit exceeded"
- **Solution**: Reduce batch size or add delays between requests
- **Gemini**: Check quota limits in Google Cloud Console
- **OpenAI**: Monitor usage in OpenAI dashboard

### Generation Issues

**Problem**: "Objects are not valid as a React child"
- **Root Cause**: Improper component export/import
- **Solution**: Ensure all components use proper JSX syntax
- **Check**: Icon components in ModelSelector render correctly

**Problem**: Black or corrupted images
- **Ollama**: Model might not be properly loaded
- **Solution**: Restart Ollama service and re-pull models
- **Check**: Verify base64 encoding in image processing

**Problem**: Very slow batch processing
- **Solution**: 
  - Reduce batch size (max 5 images recommended)
  - Lower resolution for testing
  - Use faster models (7B instead of 13B)

### UI/UX Issues

**Problem**: Settings not persisting
- **Root Cause**: LocalStorage not saving properly
- **Solution**: Check browser storage permissions
- **Debug**: Open DevTools → Application → Local Storage

**Problem**: History not loading
- **Check**: Browser storage limits (10MB typical)
- **Solution**: Use export/import to manage large datasets
- **Clear**: Reset storage if corrupted

## 🔐 Privacy & Security

### Local Generation (Ollama)
- ✅ Images never leave your device
- ✅ No internet connection required for generation
- ✅ Complete control over models and data
- ✅ No usage tracking or analytics

### Cloud Generation
- ⚠️ Images sent to provider APIs
- ⚠️ Subject to provider privacy policies
- ⚠️ API keys stored in environment variables
- ⚠️ Usage may be logged by providers

### Data Storage
- All user data stored locally in browser
- No server-side storage or user accounts
- Export/import for backup and migration
- Clear all data option in settings

## 🎯 Performance Tips

### For Best Results
1. **Image Quality**: Use high-resolution source images (1024x1024+)
2. **Lighting**: Well-lit photos work better than dark/blurry images
3. **Composition**: Clear subject focus improves generation quality
4. **Style Mixing**: Start with single styles, then experiment with combinations

### Optimization
1. **Local Generation**: 
   - Use 7B models for faster results
   - Enable GPU acceleration if available
   - Close other heavy applications

2. **Cloud Generation**:
   - Batch smaller groups (2-3 images)
   - Use appropriate resolution for output needs
   - Monitor API usage and costs

3. **Browser Performance**:
   - Clear history periodically
   - Export large datasets
   - Use modern browsers (Chrome, Firefox, Safari)

## 📱 System Requirements

### Minimum
- **OS**: Windows 10, macOS 10.15, Ubuntu 18.04
- **RAM**: 4GB (8GB+ for Ollama)
- **Storage**: 2GB free space
- **Browser**: Chrome 90+, Firefox 88+, Safari 14+

### Recommended
- **OS**: Latest versions
- **RAM**: 16GB+ (for local AI models)
- **GPU**: NVIDIA GPU with 6GB+ VRAM (for Ollama GPU acceleration)
- **Storage**: 20GB+ (for multiple AI models)
- **Internet**: Stable connection for cloud providers

## 🔄 Model Comparison

| Provider | Speed | Quality | Privacy | Cost | Setup |
|----------|-------|---------|---------|------|-------|
| Ollama | Medium | High | ✅ Best | Free | Complex |
| Gemini | Fast | High | ⚠️ Shared | Low | Easy |
| OpenAI | Medium | High | ⚠️ Shared | Higher | Easy |

## 📊 File Structure

```
src/
├── components/          # React components
│   ├── Header.tsx      # Main header with branding
│   ├── ModelSelector.tsx    # AI provider selection
│   ├── StyleMixer.tsx       # Style selection and mixing
│   ├── AdvancedOptions.tsx  # Generation settings
│   ├── GenerationStep.tsx   # Progress display
│   ├── ResultsStep.tsx      # Results viewing
│   ├── HistoryStep.tsx      # Image history
│   └── StorageManager.tsx   # Data management
├── services/           # API integrations
│   ├── ollamaService.ts     # Local Ollama API
│   ├── geminiService.ts     # Google Gemini API
│   └── openaiService.ts     # OpenAI API
├── hooks/              # Custom React hooks
│   ├── useLocalStorage.ts   # Persistent storage
│   ├── useImageHistory.ts   # History management
│   └── useImageGeneration.ts # Generation logic
├── utils/              # Utility functions
│   └── localStorage.ts      # Storage management
├── types/              # TypeScript definitions
├── constants/          # App constants and presets
└── App.tsx            # Main application component
```

## 🚨 Known Limitations

1. **Ollama Setup**: Requires technical knowledge for initial setup
2. **Model Size**: Large models need significant disk space and RAM
3. **Generation Time**: Local models can be slow on modest hardware
4. **API Costs**: Cloud providers charge per generation
5. **Browser Storage**: Limited to ~10MB for image history
6. **Batch Processing**: Large batches may cause memory issues

## 🆘 Support & FAQ

### FAQ

**Q: Which AI provider should I choose?**
A: For privacy: Ollama. For speed: Gemini. For quality: Any work well.

**Q: Can I use this offline?**
A: Yes, with Ollama models installed, full offline operation is supported.

**Q: How much do cloud providers cost?**
A: Gemini: ~$0.01 per image, OpenAI: ~$0.04 per image (varies by resolution).

**Q: Can I add my own styles?**
A: Currently styles are preset, but you can modify the constants file.

**Q: Is my data safe?**
A: With Ollama, completely safe. With cloud providers, subject to their policies.

### Getting Help

1. **Check the console**: Open DevTools for error messages
2. **Verify setup**: Ensure all prerequisites are installed
3. **Test providers**: Try different AI providers to isolate issues
4. **Clear data**: Reset settings if experiencing persistent issues

---

*Built with React, TypeScript, and multiple AI providers for maximum flexibility and performance.*

**Version**: 1.0.0 | **Last Updated**: September 2025
