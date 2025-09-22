import { GoogleGenAI } from "@google/genai";

export class GeminiService {
  private client: GoogleGenAI;

  constructor(apiKey: string) {
    this.client = new GoogleGenAI({ apiKey });
  }

  async generateImage(
    imageFile: File, 
    prompt: string, 
    model: string = 'gemini-2.0-flash-exp'
  ): Promise<string> {
    const imagePart = await this.fileToGenerativePart(imageFile);
    
    const response = await this.client.models.generateContent({
      model,
      contents: {
        parts: [imagePart, { text: prompt }],
      },
      config: {
        responseModalities: ['IMAGE', 'TEXT'],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData?.data) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }

    throw new Error("No image generated");
  }

  private async fileToGenerativePart(file: File) {
    const base64Data = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        resolve(result.split(',')[1]);
      };
      reader.readAsDataURL(file);
    });

    return {
      inlineData: {
        data: base64Data,
        mimeType: file.type,
      },
    };
  }
}