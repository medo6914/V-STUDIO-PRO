
import React, { useState, useEffect, useRef } from 'react';
import { 
  VideoAspectRatio, 
  AnimationStyle, 
  Language, 
  Project, 
  Scene,
  VideoClip
} from './types';
import { GeminiService } from './services/gemini';

const Header: React.FC<{ mode: 'creation' | 'editing', onModeChange: (m: 'creation' | 'editing') => void }> = ({ mode, onModeChange }) => (
  <header className="p-4 border-b border-white/10 flex justify-between items-center glass sticky top-0 z-50">
    <div className="flex items-center gap-4">
      <div className="w-12 h-12 bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-2xl shadow-indigo-500/20">
        <i className="fas fa-clapperboard text-white text-xl"></i>
      </div>
      <div>
        <h1 className="text-xl font-bold tracking-tight">V-STUDIO <span className="text-indigo-500 font-black">PRO</span></h1>
        <div className="flex gap-1 mt-1">
          <button 
            onClick={() => onModeChange('creation')}
            className={`px-3 py-0.5 rounded-full text-[9px] font-black uppercase transition-all tracking-wider ${mode === 'creation' ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' : 'bg-neutral-800 text-neutral-500 hover:bg-neutral-700'}`}
          >
            Script-to-Film / من نص لفيلم
          </button>
          <button 
            onClick={() => onModeChange('editing')}
            className={`px-3 py-0.5 rounded-full text-[9px] font-black uppercase transition-all tracking-wider ${mode === 'editing' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'bg-neutral-800 text-neutral-500 hover:bg-neutral-700'}`}
          >
            Smart Editor / مونتاج عالمي
          </button>
        </div>
      </div>
    </div>
    
    <div className="flex items-center gap-4">
      <div className="hidden lg:flex flex-col items-end mr-4">
        <span className="text-[10px] font-bold text-neutral-500 uppercase">System Status</span>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-green-400">Gemini Pro 2.5 Active</span>
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
        </div>
      </div>
      <button 
        onClick={() => window.aistudio?.openSelectKey()}
        className="w-10 h-10 rounded-2xl bg-neutral-900 border border-white/5 hover:border-white/20 hover:bg-neutral-800 transition flex items-center justify-center shadow-xl"
      >
        <i className="fas fa-gear text-neutral-400"></i>
      </button>
    </div>
  </header>
);

const App: React.FC = () => {
  const [project, setProject] = useState<Project>({
    id: '1',
    name: 'Master Production',
    script: '',
    aspectRatio: VideoAspectRatio.LANDSCAPE,
    style: AnimationStyle.CINEMATIC,
    language: Language.ARABIC,
    scenes: [],
    uploadedClips: [],
    mode: 'editing'
  });

  const [montageInstruction, setMontageInstruction] = useState('Create a cinematic masterpiece with smooth transitions and professional color grading.');
  const [masterEditPlan, setMasterEditPlan] = useState<string | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasKey, setHasKey] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<string>('Standard');
  const [selectedMusic, setSelectedMusic] = useState<string>('None');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const sfxInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio) {
        const selected = await window.aistudio.hasSelectedApiKey();
        setHasKey(selected);
      }
    };
    checkKey();
  }, []);

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newClips: VideoClip[] = files.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      previewUrl: URL.createObjectURL(file),
      isAnalyzing: false,
      analysisProgress: { trimming: 0, colorGrading: 0, audioScore: 0 }
    }));
    setProject(prev => ({ ...prev, uploadedClips: [...prev.uploadedClips, ...newClips] }));
  };

  const autoEditClip = async (clipId: string) => {
    const clip = project.uploadedClips.find(c => c.id === clipId);
    if (!clip) return;
    
    setProject(prev => ({ 
      ...prev, 
      uploadedClips: prev.uploadedClips.map(c => c.id === clipId ? { ...c, isAnalyzing: true } : c) 
    }));

    // Simulate multi-step progress for visual feedback
    const updateProgress = (step: 'trimming' | 'colorGrading' | 'audioScore', value: number) => {
      setProject(prev => ({
        ...prev,
        uploadedClips: prev.uploadedClips.map(c => 
          c.id === clipId ? { ...c, analysisProgress: { ...c.analysisProgress!, [step]: value } } : c
        )
      }));
    };

    try {
      // Phase 1: Trimming & Timing
      for(let i=0; i<=100; i+=10) { updateProgress('trimming', i); await new Promise(r => setTimeout(r, 50)); }
      
      // Phase 2: Color Grading Analysis
      for(let i=0; i<=100; i+=10) { updateProgress('colorGrading', i); await new Promise(r => setTimeout(r, 50)); }

      const analysis = await GeminiService.analyzeVideoClip(clip.previewUrl, montageInstruction + ` Using preset: ${selectedPreset}`);
      
      // Phase 3: Audio & SFX Suggestion
      for(let i=0; i<=100; i+=10) { updateProgress('audioScore', i); await new Promise(r => setTimeout(r, 50)); }

      setProject(prev => ({ 
        ...prev, 
        uploadedClips: prev.uploadedClips.map(c => c.id === clipId ? { ...c, isAnalyzing: false, analysis } : c) 
      }));
    } catch (err: any) {
      setError("Analysis failed. Video size might exceed limits.");
      setProject(prev => ({ ...prev, uploadedClips: prev.uploadedClips.map(c => c.id === clipId ? { ...c, isAnalyzing: false } : c) }));
    }
  };

  const generateMasterEditPlan = async () => {
    if (project.uploadedClips.length === 0) return;
    setIsGeneratingPlan(true);
    try {
      const plan = await GeminiService.generateMasterEditPlan(project.uploadedClips, montageInstruction + ` Color Grade: ${selectedPreset}, Music: ${selectedMusic}`);
      setMasterEditPlan(plan);
    } catch (err: any) {
      setError("Master Edit Engine failure.");
    } finally { setIsGeneratingPlan(false); }
  };

  const analyzeScript = async () => {
    if (!project.script) return;
    setIsAnalyzing(true);
    setError(null);
    try {
      const sceneData = await GeminiService.analyzeScript(project.script, project.language);
      const newScenes: Scene[] = sceneData.map((s, idx) => ({
        id: Math.random().toString(36).substr(2, 9),
        order: idx + 1,
        text: s.text || '',
        description: s.description || '',
        emotion: (s.emotion as any) || 'Calm',
        characterName: s.characterName || 'Character',
      }));
      setProject(prev => ({ ...prev, scenes: newScenes }));
    } catch (err: any) {
      setError("Script analysis failed.");
    } finally { setIsAnalyzing(false); }
  };

  const animateScene = async (sceneId: string) => {
    const scene = project.scenes.find(s => s.id === sceneId);
    if (!scene) return;
    setProject(prev => ({ ...prev, scenes: prev.scenes.map(s => s.id === sceneId ? { ...s, isGenerating: true } : s) }));
    try {
      const videoUrl = await GeminiService.generateSceneVideo(scene, project.aspectRatio, project.style, project.characterImage);
      setProject(prev => ({ ...prev, scenes: prev.scenes.map(s => s.id === sceneId ? { ...s, videoUrl, isGenerating: false } : s) }));
    } catch (err: any) {
      setError("Cinematic rendering failed. Check billing status.");
      setProject(prev => ({ ...prev, scenes: prev.scenes.map(s => s.id === sceneId ? { ...s, isGenerating: false } : s) }));
    }
  };

  if (!hasKey) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050505] p-6">
        <div className="max-w-md w-full glass p-10 rounded-[2.5rem] text-center space-y-8 border border-white/5 shadow-2xl">
          <div className="w-24 h-24 bg-gradient-to-tr from-indigo-600 to-purple-600 rounded-3xl flex items-center justify-center mx-auto shadow-indigo-500/30 shadow-2xl">
            <i className="fas fa-lock text-4xl text-white"></i>
          </div>
          <h2 className="text-3xl font-black tracking-tighter">V-STUDIO IS LOCKED</h2>
          <p className="text-neutral-500 text-sm">Please select a paid Gemini API key to access elite editing and generation tools.</p>
          <button onClick={async () => { await window.aistudio.openSelectKey(); setHasKey(true); }} className="w-full py-5 bg-indigo-600 rounded-2xl font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all">Connect API Key</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#050505] text-neutral-200">
      <Header mode={project.mode} onModeChange={(m) => setProject(p => ({...p, mode: m}))} />
      
      <main className="flex-1 flex overflow-hidden">
        <aside className="w-96 border-r border-white/5 bg-[#080808] overflow-y-auto p-6 space-y-10">
          {project.mode === 'creation' ? (
            <>
              <section className="space-y-4">
                <label className="text-[11px] font-black text-neutral-500 uppercase tracking-widest">Master Script</label>
                <textarea
                  className="w-full h-56 bg-black border border-white/5 rounded-2xl p-5 text-sm focus:ring-2 focus:ring-blue-600 outline-none resize-none leading-relaxed"
                  placeholder="Paste your script here..."
                  value={project.script}
                  onChange={(e) => setProject(p => ({...p, script: e.target.value}))}
                />
                <button onClick={analyzeScript} disabled={isAnalyzing || !project.script} className="w-full py-4 bg-blue-600 rounded-2xl text-xs font-black uppercase tracking-widest transition-all">
                  {isAnalyzing ? <i className="fas fa-spinner fa-spin mr-2"></i> : <i className="fas fa-wand-sparkles mr-2"></i>} Analyze Script
                </button>
              </section>
              <section className="space-y-4">
                <label className="text-[11px] font-black text-neutral-500 uppercase tracking-widest">Character DNA</label>
                <div onClick={() => fileInputRef.current?.click()} className="w-full h-32 border-2 border-dashed border-white/5 rounded-2xl flex items-center justify-center cursor-pointer hover:bg-white/5 transition-all overflow-hidden relative group">
                  {project.characterImage ? <img src={project.characterImage} className="w-full h-full object-cover" /> : <i className="fas fa-user-plus text-neutral-700 text-2xl"></i>}
                </div>
                <input type="file" ref={fileInputRef} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { const r = new FileReader(); r.onload = () => setProject(p => ({...p, characterImage: r.result as string})); r.readAsDataURL(f); } }} />
              </section>
            </>
          ) : (
            <>
              <section className="space-y-4">
                <label className="text-[11px] font-black text-neutral-500 uppercase tracking-widest">Production Vision / رؤية الإنتاج</label>
                <textarea className="w-full h-32 bg-black border border-white/5 rounded-2xl p-5 text-sm focus:ring-2 focus:ring-indigo-600 outline-none resize-none" placeholder="Cinematic commercial, moody travel montage..." value={montageInstruction} onChange={(e) => setMontageInstruction(e.target.value)} />
              </section>

              <section className="space-y-4">
                <label className="text-[11px] font-black text-neutral-500 uppercase tracking-widest">Cinematic Presets</label>
                <div className="grid grid-cols-2 gap-2">
                  {['Teal & Orange', 'Cool Noir', 'Vintage Warm', 'Bleach Bypass'].map(preset => (
                    <button 
                      key={preset} 
                      onClick={() => setSelectedPreset(preset)}
                      className={`p-3 rounded-xl text-[10px] font-bold border transition-all ${selectedPreset === preset ? 'bg-indigo-600 border-indigo-400' : 'bg-neutral-900 border-white/5 hover:bg-neutral-800'}`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </section>

              <section className="space-y-4">
                <label className="text-[11px] font-black text-neutral-500 uppercase tracking-widest">Audio Hub</label>
                <div className="space-y-3">
                  <select 
                    value={selectedMusic}
                    onChange={(e) => setSelectedMusic(e.target.value)}
                    className="w-full bg-neutral-900 border border-white/5 rounded-xl p-3 text-xs outline-none focus:ring-1 focus:ring-indigo-600"
                  >
                    <option value="None">Select Music Vibe</option>
                    <option value="Epic Cinematic">Epic Cinematic</option>
                    <option value="Lo-Fi Chill">Lo-Fi Chill</option>
                    <option value="Techno Pulse">Techno Pulse</option>
                    <option value="Acoustic Warmth">Acoustic Warmth</option>
                  </select>
                  <button 
                    onClick={() => sfxInputRef.current?.click()}
                    className="w-full py-3 bg-neutral-900 border border-white/5 border-dashed rounded-xl text-[10px] font-bold uppercase hover:bg-neutral-800 transition-all"
                  >
                    <i className="fas fa-waveform mr-2 text-indigo-500"></i> Upload Custom SFX
                  </button>
                  <input type="file" ref={sfxInputRef} className="hidden" accept="audio/*" multiple />
                </div>
              </section>

              <section className="pt-6 border-t border-white/5">
                <button 
                  onClick={generateMasterEditPlan} 
                  disabled={project.uploadedClips.length === 0 || isGeneratingPlan} 
                  className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl text-[11px] font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all"
                >
                  {isGeneratingPlan ? <i className="fas fa-spinner fa-spin mr-2"></i> : <i className="fas fa-sparkles mr-2"></i>}
                  Master Edit & Transition Plan
                </button>
              </section>
            </>
          )}
        </aside>

        <section className="flex-1 bg-black relative overflow-hidden flex flex-col">
          <div className="flex-1 p-10 overflow-y-auto">
            {project.mode === 'creation' ? (
              <div className="max-w-7xl mx-auto">
                <h2 className="text-4xl font-black mb-10 tracking-tighter">Production Timeline</h2>
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                  {project.scenes.map(scene => (
                    <div key={scene.id} className="bg-neutral-900/40 border border-white/5 rounded-[2.5rem] overflow-hidden group hover:border-blue-500/40 transition-all shadow-xl">
                       <div className="aspect-video relative bg-black">
                        {scene.videoUrl ? <video src={scene.videoUrl} controls className="w-full h-full object-cover" /> : 
                          <div className="absolute inset-0 flex flex-col items-center justify-center p-8 bg-neutral-900/20">
                            {scene.isGenerating ? (
                               <div className="flex flex-col items-center gap-4">
                                  <div className="animate-spin w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full shadow-lg shadow-blue-500/20"></div>
                                  <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Rendering Scene...</span>
                               </div>
                            ) : (
                              <button onClick={() => animateScene(scene.id)} className="w-16 h-16 bg-white text-black rounded-full flex items-center justify-center shadow-2xl opacity-0 group-hover:opacity-100 transition-all hover:scale-110"><i className="fas fa-play"></i></button>
                            )}
                          </div>
                        }
                       </div>
                       <div className="p-7 space-y-3">
                         <div className="flex justify-between items-center"><span className="text-[10px] font-black text-neutral-500 uppercase">Scene {scene.order}</span><span className="text-[9px] px-3 py-1 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-full font-black uppercase">{scene.emotion}</span></div>
                         <p className="text-sm italic text-neutral-300">"{scene.text}"</p>
                       </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="max-w-7xl mx-auto space-y-12 pb-20">
                <div className="flex justify-between items-end">
                  <div>
                    <h2 className="text-4xl font-black tracking-tighter">AI Master Editor</h2>
                    <p className="text-neutral-500 mt-2 font-medium">Professional grade montage, scoring, and grading.</p>
                  </div>
                  <div className="flex gap-4">
                    <button onClick={() => fileInputRef.current?.click()} className="px-6 py-3 bg-neutral-900 hover:bg-neutral-800 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all">
                       <i className="fas fa-plus mr-2"></i> Add Footage
                    </button>
                    <button className="px-8 py-3 bg-white text-black rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-2xl hover:bg-neutral-200 active:scale-95 transition-all">
                       Render Master Final
                    </button>
                  </div>
                </div>
                
                {masterEditPlan && (
                  <div className="p-8 bg-indigo-600/5 border border-indigo-500/20 rounded-[3rem] animate-in slide-in-from-top-4 shadow-2xl group overflow-hidden relative">
                    <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none group-hover:opacity-10 transition-opacity">
                      <i className="fas fa-chess text-[10rem] text-indigo-500"></i>
                    </div>
                    <div className="flex items-center gap-3 mb-8">
                      <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-600/30">
                        <i className="fas fa-clapperboard text-white text-sm"></i>
                      </div>
                      <h4 className="text-xs font-black uppercase text-indigo-400 tracking-widest">Master Edit Plan & Transition Bible</h4>
                    </div>
                    <div className="prose prose-invert prose-sm max-w-none text-neutral-300 whitespace-pre-wrap leading-relaxed">
                      {masterEditPlan}
                    </div>
                  </div>
                )}

                {project.uploadedClips.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-96 text-neutral-700 uppercase tracking-widest font-black border-2 border-dashed border-white/5 rounded-[3rem]">
                    <i className="fas fa-film text-6xl mb-6 opacity-20"></i> 
                    No Footage Assets Loaded
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-8">
                    {project.uploadedClips.map(clip => (
                      <div key={clip.id} className="bg-neutral-900/40 backdrop-blur border border-white/5 rounded-[3rem] p-8 flex flex-col lg:flex-row gap-10 group hover:border-indigo-500/30 transition-all shadow-xl">
                        <div className="w-full lg:w-[480px] aspect-video bg-black rounded-[2rem] overflow-hidden shadow-2xl relative border border-white/5 flex-shrink-0">
                          <video src={clip.previewUrl} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                          <div className="absolute top-4 left-4 flex gap-2">
                             <span className="px-2 py-1 bg-black/60 rounded-lg text-[8px] font-black uppercase backdrop-blur-md">Clip ID: {clip.id.slice(0, 6)}</span>
                          </div>
                        </div>
                        <div className="flex-1 flex flex-col">
                          <div className="flex justify-between items-start mb-6">
                            <div>
                              <h4 className="font-black text-2xl tracking-tighter uppercase">AI Frame Analysis</h4>
                              <p className="text-[10px] text-neutral-500 uppercase tracking-widest mt-1">Status: {clip.isAnalyzing ? 'Processing Intelligence' : 'Awaiting Task'}</p>
                            </div>
                            <button 
                              onClick={() => autoEditClip(clip.id)} 
                              disabled={clip.isAnalyzing} 
                              className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg ${clip.isAnalyzing ? 'bg-neutral-800 text-neutral-600' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-500/20 active:scale-95'}`}
                            >
                              {clip.isAnalyzing ? <i className="fas fa-brain fa-spin"></i> : <i className="fas fa-bolt mr-2"></i>}
                              {clip.isAnalyzing ? 'Analyzing' : 'Run Smart Analysis'}
                            </button>
                          </div>

                          {clip.isAnalyzing ? (
                            <div className="space-y-6 bg-black/40 rounded-[2rem] p-8 border border-white/5">
                               <div className="space-y-2">
                                  <div className="flex justify-between text-[9px] font-black uppercase text-neutral-500 tracking-widest">
                                    <span>Trimming & Timing Analysis</span>
                                    <span>{clip.analysisProgress?.trimming}%</span>
                                  </div>
                                  <div className="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                                    <div className="h-full bg-indigo-500 transition-all duration-300 shadow-[0_0_10px_rgba(99,102,241,0.5)]" style={{ width: `${clip.analysisProgress?.trimming}%` }}></div>
                                  </div>
                               </div>
                               <div className="space-y-2">
                                  <div className="flex justify-between text-[9px] font-black uppercase text-neutral-500 tracking-widest">
                                    <span>Color Grading Suggestion</span>
                                    <span>{clip.analysisProgress?.colorGrading}%</span>
                                  </div>
                                  <div className="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                                    <div className="h-full bg-purple-500 transition-all duration-300 shadow-[0_0_10px_rgba(168,85,247,0.5)]" style={{ width: `${clip.analysisProgress?.colorGrading}%` }}></div>
                                  </div>
                               </div>
                               <div className="space-y-2">
                                  <div className="flex justify-between text-[9px] font-black uppercase text-neutral-500 tracking-widest">
                                    <span>Audio Score Sync</span>
                                    <span>{clip.analysisProgress?.audioScore}%</span>
                                  </div>
                                  <div className="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                                    <div className="h-full bg-blue-500 transition-all duration-300 shadow-[0_0_10px_rgba(59,130,246,0.5)]" style={{ width: `${clip.analysisProgress?.audioScore}%` }}></div>
                                  </div>
                               </div>
                            </div>
                          ) : (
                            clip.analysis ? (
                               <div className="bg-neutral-800/40 border border-white/5 rounded-[2rem] p-8 text-xs text-neutral-300 whitespace-pre-wrap leading-relaxed italic animate-in fade-in zoom-in duration-500">
                                  {clip.analysis}
                               </div>
                            ) : (
                               <div className="flex-1 border-2 border-dashed border-white/5 rounded-[2rem] flex flex-col items-center justify-center text-[10px] text-neutral-700 font-black tracking-widest uppercase">
                                  <i className="fas fa-sparkles mb-3 text-2xl opacity-10"></i>
                                  Intelligence Analysis Ready
                               </div>
                            )
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="h-32 bg-[#0a0a0a] border-t border-white/5 p-5 flex gap-4 overflow-x-auto items-center">
             <div className="flex-shrink-0 w-44 h-20 border-2 border-dashed border-white/10 rounded-2xl flex flex-col items-center justify-center hover:bg-white/5 cursor-pointer transition-all group" onClick={() => fileInputRef.current?.click()}>
                <i className="fas fa-plus text-neutral-700 group-hover:text-indigo-500 transition-colors"></i>
                <span className="text-[8px] font-black uppercase tracking-tighter text-neutral-700 mt-2">Append Footage</span>
             </div>
            {project.uploadedClips.map(clip => (
               <div key={`t-${clip.id}`} className="flex-shrink-0 w-48 h-20 bg-black rounded-2xl border border-white/10 overflow-hidden hover:border-indigo-500 transition-all group relative cursor-move">
                  <img src={clip.previewUrl} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent"></div>
                  <div className="absolute bottom-2 left-3 flex items-center gap-1.5">
                    <div className={`w-1.5 h-1.5 rounded-full ${clip.analysis ? 'bg-indigo-500 animate-pulse' : 'bg-neutral-700'}`}></div>
                    <span className="text-[8px] font-black uppercase tracking-tighter text-white/50">Clip_{clip.id.slice(0, 4)}</span>
                  </div>
               </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};

export default App;
