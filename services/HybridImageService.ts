// services/HybridImageService.ts - Fixed version with working Image-to-Image capabilities

export interface GenerationResult {
  description: string;
  enhancedPrompt: string;
  imageUrl: string;
  metadata: {
    model: string;
    service: string;
    timestamp: number;
    processingTime: number;
    generationType: 'text-to-image' | 'image-to-image';
  };
}

export interface GenerationOptions {
  style?: string;
  service?: 'replicate' | 'huggingface' | 'stability' | 'local';
  resolution?: string;
  background?: string;
  intensity?: number;
  generationType?: 'text-to-image' | 'image-to-image';
}

export class HybridImageService {
  private ollamaUrl: string;
  private apiKeys: {
    huggingface?: string;
    stability?: string;
    replicate?: string;
  };
  private maxRetries: number = 3;
  private baseTimeout: number = 60000;

  constructor(
    ollamaUrl: string = 'http://localhost:11434',
    apiKeys: { huggingface?: string; stability?: string; replicate?: string } = {}
  ) {
    this.ollamaUrl = ollamaUrl;
    this.apiKeys = apiKeys;
  }

  // Enhanced main method with generation type support
  async generateImage(
    imageFileOrPrompt: File | string,
    prompt: string,
    model: string = 'bakllava',
    options: GenerationOptions = {}
  ): Promise<string> {
    try {
      const startTime = Date.now();
      const generationType = options.generationType || 'text-to-image';

      // Check if Ollama is available
      const isOllamaAvailable = await this.testOllamaConnection();

      if (!isOllamaAvailable && generationType === 'text-to-image') {
        console.warn('Ollama not available, falling back to cloud generation only');
        const cloudService: 'replicate' | 'huggingface' | 'stability' =
          options.service === 'local' || !options.service ? 'huggingface' : options.service;
        return await this.generateWithCloud(prompt, cloudService, generationType);
      }

      if (generationType === 'text-to-image') {
        return await this.handleTextToImage(imageFileOrPrompt as string, options);
      } else {
        return await this.handleImageToImage(imageFileOrPrompt as File, prompt, options);
      }

    } catch (error) {
      console.error('Image generation failed:', error);
      throw new Error(`Generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Handle text-to-image generation
  private async handleTextToImage(
    userPrompt: string,
    options: GenerationOptions
  ): Promise<string> {
    try {
      console.log('🔤 Processing text-to-image generation...');

      // Use Ollama to enhance the prompt if available
      const enhancedPrompt = await this.enhancePromptWithOllama(userPrompt, options.style || '');

      // Generate with cloud service
      const cloudService: 'replicate' | 'huggingface' | 'stability' =
        options.service === 'replicate' || options.service === 'huggingface' || options.service === 'stability'
          ? options.service
          : 'huggingface';

      return await this.generateWithCloud(enhancedPrompt, cloudService, 'text-to-image');

    } catch (error) {
      console.error('Text-to-image generation failed:', error);
      // Fallback to direct cloud generation without Ollama enhancement
      const cloudService: 'replicate' | 'huggingface' | 'stability' = 'huggingface';
      return await this.generateWithCloud(userPrompt, cloudService, 'text-to-image');
    }
  }

  // Handle image-to-image style transfer
  private async handleImageToImage(
    imageFile: File,
    stylePrompt: string,
    options: GenerationOptions
  ): Promise<string> {
    try {
      console.log('🖼️ Processing image-to-image style transfer...');

      // Use the selected cloud service for image-to-image
      const cloudService: 'replicate' | 'huggingface' | 'stability' =
        options.service === 'replicate' || options.service === 'huggingface' || options.service === 'stability'
          ? options.service
          : 'stability'; // Default to stability for img2img as it's more reliable

      return await this.generateImageToImageWithCloud(imageFile, stylePrompt, cloudService, options);

    } catch (error) {
      console.error('Image-to-image generation failed:', error);
      throw error;
    }
  }

  // Enhanced prompt optimization with Ollama (for text-to-image)
  async enhancePromptWithOllama(userPrompt: string, style: string = ''): Promise<string> {
    try {
      const availableModels = await this.getAvailableModels();
      let textModel = 'llama3.2:3b';

      // Smart model selection (same logic as before)
      const textModels = ['llama3.2', 'llama3.1', 'llama3', 'llama2', 'phi3', 'deepseek'];
      let foundTextModel = null;

      for (const modelFamily of textModels) {
        const exactMatch = availableModels.find(m => m === modelFamily);
        const taggedMatch = availableModels.find(m => m.startsWith(modelFamily + ':'));

        if (exactMatch) {
          foundTextModel = exactMatch;
          break;
        } else if (taggedMatch) {
          foundTextModel = taggedMatch;
          break;
        }
      }

      if (foundTextModel) {
        textModel = foundTextModel;
      }

      console.log(`Using text model for prompt enhancement: ${textModel}`);

      const enhancementPrompt = `Transform this user prompt into a detailed image generation prompt:

User's prompt: "${userPrompt}"
${style ? `Style: ${style}` : ''}

Create a detailed, specific prompt that includes:
- Visual details and composition
- Lighting and mood
- Camera angle and style
- Art style and quality terms

Keep it under 200 words and focused on visual elements.`;

      const payload = {
        model: textModel,
        messages: [
          {
            role: "user",
            content: enhancementPrompt
          }
        ],
        stream: false,
        options: {
          temperature: 0.3,
          top_p: 0.8,
          num_predict: 200,
          num_ctx: 1024,
          stop: ['\n\n', 'Human:', 'Assistant:']
        }
      };

      const timeout = 45000;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      try {
        const response = await fetch(`${this.ollamaUrl}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        const content = result.message?.content || result.response;

        if (!content || content.trim() === '') {
          console.warn('Empty response from Ollama, using original prompt');
          return userPrompt;
        }

        console.log('Prompt enhanced successfully with Ollama');
        return content;
      } catch (error) {
        clearTimeout(timeoutId);
        throw error;
      }

    } catch (error) {
      console.warn('Ollama prompt enhancement failed, using original:', error);
      return userPrompt;
    }
  }

  // Keep the original analyzeImage method for backward compatibility
  async analyzeImage(imageFile: File, model: string = 'bakllava'): Promise<string> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        console.log(`Image analysis attempt ${attempt}/${this.maxRetries}`);

        const processedFile = attempt > 1 ? await this.compressImageForAnalysis(imageFile) : imageFile;
        const base64Image = await this.fileToBase64(processedFile);

        const availableModels = await this.getAvailableModels();
        console.log('Available Ollama models:', availableModels);

        let foundModel = availableModels.find(m => m === model);
        if (!foundModel) {
          foundModel = availableModels.find(m => m.startsWith(model + ':') || m.startsWith(model.split(':')[0] + ':'));
        }

        if (foundModel) {
          model = foundModel;
          console.log(`Using vision model: ${model}`);
        } else {
          const visionModels = availableModels.filter(m =>
            m.includes('llava') || m.includes('bakllava') || m.includes('vision')
          );
          if (visionModels.length > 0) {
            model = visionModels[0];
            console.log(`Using alternative vision model: ${model}`);
          } else {
            throw new Error(`No vision model available. Please install: ollama pull bakllava`);
          }
        }

        const isLargeModel = !model.includes('3b') && !model.includes('1b');
        const timeoutMultiplier = attempt * 1.5;
        const timeout = Math.min(this.baseTimeout * timeoutMultiplier, 180000);

        console.log(`Using timeout: ${timeout}ms for attempt ${attempt}`);

        const analysisPrompt = attempt === 1
          ? `Analyze this person's appearance for creating a cinematic portrait. Describe:
            - Facial features, hair color/style, age and gender appearance
            - Clothing, accessories, and overall styling
            - Current pose, expression, and mood
            - Lighting and background elements
            Be detailed and specific for image generation purposes.`
          : `Quickly describe this person's key visual features: face, hair, clothing, pose. Keep it concise for image generation.`;

        const payload = {
          model,
          messages: [
            {
              role: "user",
              content: analysisPrompt,
              images: [base64Image]
            }
          ],
          stream: false,
          options: {
            temperature: 0.1,
            top_p: 0.9,
            num_ctx: attempt > 1 ? 1024 : 2048,
            num_predict: attempt > 1 ? 150 : 300
          }
        };

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);

        try {
          const response = await fetch(`${this.ollamaUrl}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: controller.signal
          });

          clearTimeout(timeoutId);

          if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Ollama API error: ${response.status} ${response.statusText} - ${errorText}`);
          }

          const result = await response.json();
          const content = result.message?.content || result.response;

          if (!content || content.trim() === '') {
            throw new Error('Empty response from Ollama vision model');
          }

          console.log('Image analysis completed successfully');
          return content;
        } catch (fetchError) {
          clearTimeout(timeoutId);
          throw fetchError;
        }

      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        console.warn(`Attempt ${attempt} failed:`, lastError.message);

        if (attempt < this.maxRetries) {
          const delay = Math.min(1000 * attempt, 5000);
          console.log(`Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    console.error('All image analysis attempts failed:', lastError);
    throw new Error(`Failed to analyze image with Ollama after ${this.maxRetries} attempts: ${lastError?.message || 'Unknown error'}`);
  }

  // Keep original createCinematicPrompt for backward compatibility
  async createCinematicPrompt(
    personDescription: string,
    style: string,
    options: GenerationOptions = {}
  ): Promise<string> {
    try {
      const availableModels = await this.getAvailableModels();
      let textModel = 'llama3.2:3b';

      const textModels = ['llama3.2', 'llama3.1', 'llama3', 'llama2', 'phi3', 'deepseek'];
      let foundTextModel = null;

      for (const modelFamily of textModels) {
        const exactMatch = availableModels.find(m => m === modelFamily);
        const taggedMatch = availableModels.find(m => m.startsWith(modelFamily + ':'));

        if (exactMatch) {
          foundTextModel = exactMatch;
          break;
        } else if (taggedMatch) {
          foundTextModel = taggedMatch;
          break;
        }
      }

      if (foundTextModel) {
        textModel = foundTextModel;
      }

      console.log(`Using text model: ${textModel}`);

      const shortPrompt = `Transform this description into a professional photography prompt:

${personDescription}

Style: ${style}

Create a concise prompt with: lighting, camera settings, composition, and mood. Keep it under 200 words.`;

      const payload = {
        model: textModel,
        messages: [
          {
            role: "user",
            content: shortPrompt
          }
        ],
        stream: false,
        options: {
          temperature: 0.3,
          top_p: 0.8,
          num_predict: 200,
          num_ctx: 1024,
          stop: ['\n\n', 'Human:', 'Assistant:']
        }
      };

      const timeout = 45000;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      try {
        const response = await fetch(`${this.ollamaUrl}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        const content = result.message?.content || result.response;

        if (!content || content.trim() === '') {
          console.warn('Empty response from text model, using fallback');
          return this.createFallbackPrompt(personDescription, style);
        }

        console.log('Prompt enhancement completed successfully');
        return content;
      } catch (error) {
        clearTimeout(timeoutId);
        throw error;
      }

    } catch (error) {
      console.warn('Prompt enhancement failed, using fallback:', error);
      return this.createFallbackPrompt(personDescription, style);
    }
  }

  // FIXED: Generate image-to-image with cloud services
  async generateImageToImageWithCloud(
    imageFile: File,
    stylePrompt: string,
    service: 'replicate' | 'huggingface' | 'stability',
    options: GenerationOptions = {}
  ): Promise<string> {
    console.log(`Generating image-to-image with ${service}...`);

    // Try services in fallback order if the primary fails
    const serviceOrder: ('replicate' | 'huggingface' | 'stability')[] = [
      service,
      'stability', // Most reliable for img2img
      'replicate',  // Good backup
      'huggingface' // Last resort with limited models
    ];

    const uniqueServices = [...new Set(serviceOrder)];
    let lastError: Error | null = null;

    for (const currentService of uniqueServices) {
      try {
        console.log(`Attempting image-to-image with ${currentService}...`);

        switch (currentService) {
          case 'stability':
            return await this.generateImageToImageStability(imageFile, stylePrompt, options);
          case 'replicate':
            return await this.generateImageToImageReplicate(imageFile, stylePrompt, options);
          case 'huggingface':
            return await this.generateImageToImageHuggingFace(imageFile, stylePrompt, options);
        }
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        console.warn(`${currentService} image-to-image failed:`, lastError.message);

        if (currentService !== uniqueServices[uniqueServices.length - 1]) {
          console.log(`Falling back to next service...`);
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
    }

    throw new Error(`All image-to-image services failed. Last error: ${lastError?.message || 'Unknown error'}`);
  }

  // FIXED: Image-to-Image with Hugging Face using working models
  private async generateImageToImageHuggingFace(
    imageFile: File,
    stylePrompt: string,
    options: GenerationOptions = {}
  ): Promise<string> {
    const token = process.env.HUGGINGFACE_TOKEN || this.apiKeys.huggingface;

    if (!token) {
      throw new Error('Hugging Face token not provided');
    }

    // Updated list of working models that support image-to-image

    const img2imgModels = [
      "Qwen/Qwen-Image-Edit",
      "black-forest-labs/FLUX.1-Kontext-dev",
      "QuantStack/Qwen-Image-Edit-GGUF",
      "stabilityai/stable-diffusion-xl-refiner-1.0",
      "stabilityai/stable-diffusion-2-inpainting"
    ];


    const base64Image = await this.fileToBase64(imageFile);

    for (const model of img2imgModels) {
      try {
        console.log(`Trying Hugging Face img2img model: ${model}`);

        // Use a generic approach that should work with most SD models
        const payload = {
          inputs: {
            prompt: stylePrompt,
            image: base64Image, // Send as raw base64, not data URL
          },
          parameters: {
            num_inference_steps: 20,
            guidance_scale: 7.5,
            strength: 0.75, // How much to change the original image
            width: 512,
            height: 512
          }
        };

        const response = await Promise.race([
          fetch(`https://api-inference.huggingface.co/models/${model}`, {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            method: "POST",
            body: JSON.stringify(payload),
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('Request timeout')), 90000) // Longer timeout
          )
        ]);

        if (response.ok) {
          const blob = await response.blob();

          if (blob.size > 0 && blob.type.startsWith('image/')) {
            console.log(`Successfully generated image-to-image with ${model}`);
            return URL.createObjectURL(blob);
          }
        }

        const errorText = await response.text().catch(() => 'Unknown error');
        console.warn(`Model ${model} failed: ${errorText}`);

        // If we get a model loading error, wait a bit and continue
        if (errorText.includes('loading') || errorText.includes('currently loading')) {
          console.log('Model is loading, trying next model...');
          continue;
        }

      } catch (error) {
        console.warn(`Model ${model} failed:`, error);
        continue;
      }
    }

    throw new Error('All Hugging Face image-to-image models failed or are unavailable');
  }

  // Image-to-Image with Stability AI
  private async generateImageToImageStability(
    imageFile: File,
    stylePrompt: string,
    options: GenerationOptions = {}
  ): Promise<string> {
    const apiKey = process.env.STABILITY_API_KEY || this.apiKeys.stability;

    if (!apiKey) {
      throw new Error('Stability AI API key not provided');
    }

    try {
      const formData = new FormData();
      formData.append('init_image', imageFile);
      formData.append('text_prompts[0][text]', stylePrompt);
      formData.append('text_prompts[0][weight]', '1');
      formData.append('cfg_scale', '7');
      formData.append('image_strength', '0.35'); // How much to preserve original image
      formData.append('steps', '30');
      formData.append('samples', '1');

      const response = await fetch(
        'https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/image-to-image',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
          },
          body: formData,
        }
      );

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`Stability AI API error: ${response.status} - ${errorData}`);
      }

      const result = await response.json();

      if (result.artifacts?.[0]?.base64) {
        const base64 = result.artifacts[0].base64;
        return `data:image/png;base64,${base64}`;
      }

      throw new Error('No image generated from Stability AI');
    } catch (error) {
      console.error('Stability AI image-to-image failed:', error);
      throw error;
    }
  }

  // Image-to-Image with Replicate
  private async generateImageToImageReplicate(
    imageFile: File,
    stylePrompt: string,
    options: GenerationOptions = {}
  ): Promise<string> {
    const token = process.env.REPLICATE_API_TOKEN || this.apiKeys.replicate;

    if (!token) {
      throw new Error('Replicate token not provided');
    }

    try {
      // Convert image to base64 data URL
      const base64Image = await this.fileToBase64(imageFile);
      const dataUrl = `data:${imageFile.type};base64,${base64Image}`;

      const response = await fetch("https://api.replicate.com/v1/predictions", {
        method: "POST",
        headers: {
          Authorization: `Token ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          version: "ac732df83cea7fff18b8472768c88ad041fa750ff7682a21affe81863cbe77e4", // SDXL
          input: {
            image: dataUrl,
            prompt: stylePrompt,
            num_inference_steps: 30,
            guidance_scale: 7.5,
            strength: 0.8 // How much to change the image
          }
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`Replicate API error: ${response.status} - ${errorData}`);
      }

      const prediction = await response.json();

      return new Promise((resolve, reject) => {
        const timeout = 300000; // 5 minutes
        const startTime = Date.now();

        const checkStatus = async () => {
          try {
            if (Date.now() - startTime > timeout) {
              reject(new Error('Generation timeout'));
              return;
            }

            const statusResponse = await fetch(
              `https://api.replicate.com/v1/predictions/${prediction.id}`,
              { headers: { Authorization: `Token ${token}` } }
            );

            if (!statusResponse.ok) {
              throw new Error('Status check failed');
            }

            const status = await statusResponse.json();

            if (status.status === 'succeeded') {
              if (status.output && status.output.length > 0) {
                resolve(status.output[0]);
              } else {
                reject(new Error('No output from Replicate'));
              }
            } else if (status.status === 'failed') {
              reject(new Error(`Generation failed: ${status.error || 'Unknown error'}`));
            } else if (status.status === 'canceled') {
              reject(new Error('Generation canceled'));
            } else {
              setTimeout(checkStatus, 2000);
            }
          } catch (error) {
            reject(error);
          }
        };

        checkStatus();
      });
    } catch (error) {
      console.error('Replicate image-to-image failed:', error);
      throw error;
    }
  }

  // Support both text-to-image and image-to-image
  async generateWithCloud(
    promptOrImageData: string,
    service: 'replicate' | 'huggingface' | 'stability' = 'huggingface',
    generationType: 'text-to-image' | 'image-to-image' = 'text-to-image'
  ): Promise<string> {
    if (generationType === 'image-to-image') {
      throw new Error('Use generateImageToImageWithCloud for image-to-image generation');
    }

    // Existing text-to-image logic
    const serviceOrder: ('replicate' | 'huggingface' | 'stability')[] = [
      service,
      'huggingface',
      'stability',
      'replicate'
    ];

    const uniqueServices = [...new Set(serviceOrder)];
    let lastError: Error | null = null;

    for (const currentService of uniqueServices) {
      try {
        console.log(`Attempting text-to-image generation with ${currentService}...`);

        switch (currentService) {
          case 'replicate':
            return await this.generateTextToImageReplicate(promptOrImageData);
          case 'huggingface':
            return await this.generateTextToImageHuggingFace(promptOrImageData);
          case 'stability':
            return await this.generateTextToImageStability(promptOrImageData);
        }
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        console.warn(`${currentService} generation failed:`, lastError.message);

        if (currentService !== uniqueServices[uniqueServices.length - 1]) {
          console.log(`Falling back to next service...`);
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
    }

    throw new Error(`All cloud services failed. Last error: ${lastError?.message || 'Unknown error'}`);
  }

  // Text-to-image with Hugging Face using working models
  private async generateTextToImageHuggingFace(prompt: string): Promise<string> {
    const token = process.env.HUGGINGFACE_TOKEN || this.apiKeys.huggingface;

    if (!token) {
      throw new Error('Hugging Face token not provided');
    }

    const models = [
      "black-forest-labs/FLUX.1-dev", // Updated working models
      "stabilityai/stable-diffusion-3-medium-diffusers",
      "stable-diffusion-v1-5/stable-diffusion-v1-5",
      "CompVis/stable-diffusion-v1-4",
      "runwayml/stable-diffusion-v1-5"
    ];

    for (const model of models) {
      try {
        console.log(`Trying Hugging Face text-to-image model: ${model}`);

        const response = await Promise.race([
          fetch(`https://api-inference.huggingface.co/models/${model}`, {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            method: "POST",
            body: JSON.stringify({
              inputs: prompt,
              parameters: {
                num_inference_steps: 30,
                guidance_scale: 7.5,
                width: 1024,
                height: 1024
              }
            }),
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('Request timeout')), 90000) // Longer timeout
          )
        ]);

        if (response.ok) {
          const blob = await response.blob();

          if (blob.size > 0 && blob.type.startsWith('image/')) {
            console.log(`Successfully generated text-to-image with ${model}`);
            return URL.createObjectURL(blob);
          }
        }

        const errorText = await response.text().catch(() => 'Unknown error');
        console.warn(`Model ${model} failed: ${errorText}`);

      } catch (error) {
        console.warn(`Model ${model} failed:`, error);
        continue;
      }
    }

    throw new Error('All Hugging Face text-to-image models failed');
  }

  // Original Stability method for text-to-image  
  private async generateTextToImageStability(prompt: string): Promise<string> {
    const apiKey = process.env.STABILITY_API_KEY || this.apiKeys.stability;

    if (!apiKey) {
      throw new Error('Stability AI API key not provided');
    }

    try {
      const response = await fetch(
        "https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image",
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            text_prompts: [{ text: prompt, weight: 1 }],
            cfg_scale: 7,
            height: 1024,
            width: 1024,
            steps: 30,
            samples: 1,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`Stability AI API error: ${response.status} - ${errorData}`);
      }

      const result = await response.json();

      if (result.artifacts?.[0]?.base64) {
        const base64 = result.artifacts[0].base64;
        return `data:image/png;base64,${base64}`;
      }

      throw new Error('No image generated from Stability AI');
    } catch (error) {
      throw error;
    }
  }

  // Original Replicate method for text-to-image
  private async generateTextToImageReplicate(prompt: string): Promise<string> {
    const token = process.env.REPLICATE_API_TOKEN || this.apiKeys.replicate;

    if (!token) {
      throw new Error('Replicate token not provided');
    }

    try {
      const response = await fetch("https://api.replicate.com/v1/predictions", {
        method: "POST",
        headers: {
          Authorization: `Token ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          version: "ac732df83cea7fff18b8472768c88ad041fa750ff7682a21affe81863cbe77e4",
          input: {
            prompt,
            num_inference_steps: 30,
            guidance_scale: 7.5,
            width: 1024,
            height: 1024
          }
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`Replicate API error: ${response.status} - ${errorData}`);
      }

      const prediction = await response.json();

      return new Promise((resolve, reject) => {
        const startTime = Date.now();
        const timeout = 300000;

        const checkStatus = async () => {
          try {
            if (Date.now() - startTime > timeout) {
              reject(new Error('Generation timeout'));
              return;
            }

            const statusResponse = await fetch(
              `https://api.replicate.com/v1/predictions/${prediction.id}`,
              { headers: { Authorization: `Token ${token}` } }
            );

            if (!statusResponse.ok) {
              throw new Error('Status check failed');
            }

            const status = await statusResponse.json();

            if (status.status === 'succeeded') {
              if (status.output && status.output.length > 0) {
                resolve(status.output[0]);
              } else {
                reject(new Error('No output from Replicate'));
              }
            } else if (status.status === 'failed') {
              reject(new Error(`Generation failed: ${status.error || 'Unknown error'}`));
            } else if (status.status === 'canceled') {
              reject(new Error('Generation canceled'));
            } else {
              setTimeout(checkStatus, 2000);
            }
          } catch (error) {
            reject(error);
          }
        };

        checkStatus();
      });
    } catch (error) {
      throw error;
    }
  }

  // Keep original methods for backward compatibility
  private async generateWithHuggingFace(prompt: string): Promise<string> {
    return this.generateTextToImageHuggingFace(prompt);
  }

  private async generateWithStability(prompt: string): Promise<string> {
    return this.generateTextToImageStability(prompt);
  }

  private async generateWithReplicate(prompt: string): Promise<string> {
    return this.generateTextToImageReplicate(prompt);
  }

  async generatePortrait(
    imageFile: File,
    style: string,
    service: 'replicate' | 'huggingface' | 'stability' = 'stability',
    options: GenerationOptions = {}
  ): Promise<{ description: string; enhancedPrompt: string; image: string }> {
    const startTime = Date.now();

    try {
      console.log('🔍 Analyzing image locally with Ollama...');
      const description = await this.analyzeImage(imageFile);

      console.log('✨ Creating enhanced cinematic prompt...');
      const enhancedPrompt = await this.createCinematicPrompt(description, style, options);

      console.log(`🎨 Generating image with ${service}...`);
      const image = await this.generateWithCloud(enhancedPrompt, service);

      const processingTime = Date.now() - startTime;
      console.log(`✅ Portrait generated successfully in ${processingTime}ms`);

      return { description, enhancedPrompt, image };
    } catch (error) {
      console.error('❌ Portrait generation pipeline failed:', error);
      throw error;
    }
  }

  async testOllamaConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.ollamaUrl}/api/tags`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(5000)
      });

      if (response.ok) {
        const data = await response.json();
        const modelNames = data.models?.map((m: any) => m.name) || [];
        console.log('Available Ollama models:', `(${modelNames.length})`, modelNames);
        return true;
      }

      return false;
    } catch (error) {
      console.warn('Ollama connection test failed:', error);
      return false;
    }
  }

  async getAvailableModels(): Promise<string[]> {
    try {
      const response = await fetch(`${this.ollamaUrl}/api/tags`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) return [];

      const data = await response.json();
      return data.models?.map((model: any) => model.name) || [];
    } catch (error) {
      console.warn('Failed to get Ollama models:', error);
      return [];
    }
  }

  private async fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        resolve(result.split(',')[1]);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  private createFallbackPrompt(personDescription: string, style: string): string {
    return `Professional cinematic portrait photography of ${personDescription}. ${style} style. Studio lighting, dramatic shadows, high resolution, professional camera, shallow depth of field, artistic composition, film grain texture, color graded, masterpiece quality.`;
  }

  private async compressImageForAnalysis(file: File): Promise<File> {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      const img = new Image();

      img.onload = () => {
        const maxDimension = 512;
        const ratio = Math.min(maxDimension / img.width, maxDimension / img.height);
        canvas.width = img.width * ratio;
        canvas.height = img.height * ratio;

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        canvas.toBlob((blob) => {
          resolve(new File([blob!], `compressed_${file.name}`, { type: 'image/jpeg' }));
        }, 'image/jpeg', 0.7);
      };

      img.src = URL.createObjectURL(file);
    });
  }

  static isValidImageFile(file: File): boolean {
    const validTypes = ['image/jpeg', 'image/png', 'image/heic', 'image/webp'];
    const maxSize = 10 * 1024 * 1024; // 10MB

    return validTypes.includes(file.type) && file.size <= maxSize;
  }

  static async compressImage(file: File, maxWidth: number = 1024): Promise<File> {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      const img = new Image();

      img.onload = () => {
        const ratio = Math.min(maxWidth / img.width, maxWidth / img.height);
        canvas.width = img.width * ratio;
        canvas.height = img.height * ratio;

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        canvas.toBlob((blob) => {
          resolve(new File([blob!], file.name, { type: file.type }));
        }, file.type, 0.8);
      };

      img.src = URL.createObjectURL(file);
    });
  }

  private async generateMockImage(imageFile: File, prompt: string): Promise<string> {
    await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 3000));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    const img = new Image();

    return new Promise((resolve) => {
      img.onload = () => {
        canvas.width = 1024;
        canvas.height = 1024;

        const gradient = ctx.createLinearGradient(0, 0, 0, 1024);
        gradient.addColorStop(0, 'rgba(20, 20, 40, 0.8)');
        gradient.addColorStop(1, 'rgba(40, 20, 20, 0.8)');

        const scale = Math.max(1024 / img.width, 1024 / img.height);
        const scaledWidth = img.width * scale;
        const scaledHeight = img.height * scale;
        const offsetX = (1024 - scaledWidth) / 2;
        const offsetY = (1024 - scaledHeight) / 2;

        ctx.drawImage(img, offsetX, offsetY, scaledWidth, scaledHeight);

        ctx.globalCompositeOperation = 'overlay';
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 1024, 1024);

        ctx.globalCompositeOperation = 'multiply';
        const vignette = ctx.createRadialGradient(512, 512, 0, 512, 512, 600);
        vignette.addColorStop(0, 'rgba(255, 255, 255, 1)');
        vignette.addColorStop(1, 'rgba(100, 100, 100, 1)');
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, 1024, 1024);

        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.font = '24px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('DEMO MODE - Configure API keys for full generation', 512, 50);

        canvas.toBlob((blob) => {
          resolve(URL.createObjectURL(blob!));
        }, 'image/png', 0.9);
      };

      img.src = URL.createObjectURL(imageFile);
    });
  }
}