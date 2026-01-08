
import { GoogleGenAI } from "@google/genai";

const MODEL_NAME = 'gemini-2.5-flash-image';

export async function editHomeImage(
  prompt: string,
  roomImage?: { base64: string; mimeType: string },
  furnitureImage?: { base64: string; mimeType: string }
): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const parts: any[] = [];

  if (roomImage) {
    parts.push({
      inlineData: {
        data: roomImage.base64,
        mimeType: roomImage.mimeType,
      },
    });
  }

  if (furnitureImage) {
    parts.push({
      inlineData: {
        data: furnitureImage.base64,
        mimeType: furnitureImage.mimeType,
      },
    });
  }

  // Final prompt construction
  const fullPrompt = roomImage && furnitureImage 
    ? `请将提供的家具照片合成到这张房间照片中。${prompt}`
    : roomImage 
      ? `在这张房间照片的基础上进行修改：${prompt}`
      : prompt;

  parts.push({ text: fullPrompt });

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: { parts },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    throw new Error("模型未返回图像数据");
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
}
