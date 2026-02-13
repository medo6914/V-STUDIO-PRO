
export enum VideoAspectRatio {
  SHORTS = '9:16',
  LANDSCAPE = '16:9'
}

export enum AnimationStyle {
  CALM = 'Calm',
  CINEMATIC = 'Cinematic',
  CARTOON = 'Cartoon',
  DRAMATIC = 'Dramatic'
}

export enum Language {
  ARABIC = 'Arabic',
  ENGLISH = 'English'
}

export interface VideoClip {
  id: string;
  file?: File;
  previewUrl: string;
  duration?: number;
  analysis?: string;
  suggestedAction?: string;
  isAnalyzing?: boolean;
  analysisProgress?: {
    trimming: number;
    colorGrading: number;
    audioScore: number;
  };
}

export interface Scene {
  id: string;
  order: number;
  text: string;
  description: string;
  emotion: 'Sad' | 'Excited' | 'Angry' | 'Calm';
  characterName: string;
  videoUrl?: string;
  isGenerating?: boolean;
}

export interface Project {
  id: string;
  name: string;
  script: string;
  aspectRatio: VideoAspectRatio;
  style: AnimationStyle;
  language: Language;
  characterImage?: string; // base64
  scenes: Scene[];
  uploadedClips: VideoClip[];
  mode: 'creation' | 'editing';
}
