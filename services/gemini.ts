
import { GoogleGenAI, Type } from "@google/genai";
import { Scene, VideoAspectRatio, AnimationStyle, VideoClip } from "../types";

export class GeminiService {
  private static getAiClient() {
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  static async analyzeScript(script: string, language: string): Promise<Partial<Scene>[]> {
    const ai = this.getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Analyze the following story script and break it down into scenes. 
      For each scene, provide a descriptive visual prompt for animation, the character involved, and the emotion.
      Script: ${script}
      Language: ${language}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING, description: "The original line or text from the script." },
              description: { type: Type.STRING, description: "Detailed visual description for AI video generation." },
              emotion: { type: Type.STRING, enum: ["Sad", "Excited", "Angry", "Calm"] },
              characterName: { type: Type.STRING }
            },
            required: ["text", "description", "emotion", "characterName"]
          }
        }
      }
    });

    try {
      return JSON.parse(response.text || "[]");
    } catch (e) {
      console.error("Failed to parse script analysis", e);
      return [];
    }
  }

  static async analyzeVideoClip(clipUrl: string, userInstruction: string): Promise<string> {
    const ai = this.getAiClient();
    
    const response = await fetch(clipUrl);
    const blob = await response.blob();
    const base64 = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
      reader.readAsDataURL(blob);
    });

    const result = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        {
          inlineData: {
            data: base64,
            mimeType: 'video/mp4'
          }
        },
        { text: `Acting as a world-class senior video editor and director, analyze this clip based on this goal: ${userInstruction}.
        Provide a professional critique in Markdown:
        ### 1. Cinematic Quality Check
        ### 2. Precise Trimming & Timing Instructions
        ### 3. Professional Color Grading (Specific LUT/Parameter suggestions for consistent look)
        ### 4. Smart Transition Recommendation (Suggest J-cuts, L-cuts, or match cuts specifically)
        Maintain a high-end, professional tone.` }
      ]
    });

    return result.text || "No analysis generated.";
  }

  static async generateMasterEditPlan(clips: VideoClip[], instruction: string): Promise<string> {
    const ai = this.getAiClient();
    const clipSummaries = clips.map((c, i) => `Clip ${i+1} Assessment: ${c.analysis?.substring(0, 200) || 'Raw footage'}`).join('\n');

    const result = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `You are an elite Hollywood Film Editor. Based on the vision: "${instruction}", create a comprehensive Master Edit Plan for these ${clips.length} clips.
      
      Clip Context:
      ${clipSummaries}
      
      Structure your response with:
      1. NARRATIVE SEQUENCING: The high-impact order.
      2. TRANSITION BIBLE: Specific points for J-cuts, L-cuts, Speed Ramps, or Match Cuts with rationales for each.
      3. CINEMATIC LOOK: Defined color profile and lighting mood.
      4. SOUND DESIGN & SCORING: Music genre (BPM/Mood) and SFX placement strategy (Whooshes, Ambient layers).
      5. AUDIO MIXING: Specific instructions for music ducking and SFX priority.`
    });

    return result.text || "Master plan generation failed.";
  }

  static async generateSceneVideo(
    scene: Scene, 
    aspectRatio: VideoAspectRatio, 
    style: AnimationStyle, 
    characterImage?: string
  ): Promise<string> {
    const ai = this.getAiClient();
    
    const prompt = `Cinematic animation: ${scene.description}. Style: ${style}. Mood: ${scene.emotion}. Character: ${scene.characterName}. 4K resolution, professional lighting, photorealistic textures. High-end motion blur.`;

    const videoConfig = {
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      config: {
        numberOfVideos: 1,
        resolution: '720p' as const,
        aspectRatio: aspectRatio === VideoAspectRatio.SHORTS ? '9:16' as const : '16:9' as const,
      }
    };

    const payload: any = { ...videoConfig };
    if (characterImage) {
      payload.image = {
        imageBytes: characterImage.split(',')[1],
        mimeType: 'image/png'
      };
    }

    let operation = await ai.models.generateVideos(payload);

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 8000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) throw new Error("Video generation failed.");

    const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  }
}
