
import React, { useState, useCallback, useRef } from 'react';
import { editHomeImage } from './services/geminiService';
import { ImageState, HistoryItem } from './types';

// Helper to convert file to base64
const fileToBase64 = (file: File): Promise<ImageState> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve({
        url: result,
        base64: base64,
        mimeType: file.type
      });
    };
    reader.onerror = error => reject(error);
  });
};

const App: React.FC = () => {
  const [roomImage, setRoomImage] = useState<ImageState | null>(null);
  const [furnitureImage, setFurnitureImage] = useState<ImageState | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const roomInputRef = useRef<HTMLInputElement>(null);
  const furnitureInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>, type: 'room' | 'furniture') => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const imageData = await fileToBase64(file);
      if (type === 'room') setRoomImage(imageData);
      else setFurnitureImage(imageData);
      setError(null);
    } catch (err) {
      setError('文件读取失败，请重试');
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!roomImage && !prompt) {
      setError('请上传房间照片或输入修改指令');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const result = await editHomeImage(
        prompt || "将家具摆放在合适的位置，保持光影自然和谐",
        roomImage || undefined,
        furnitureImage || undefined
      );
      setResultImage(result);
      
      const newHistoryItem: HistoryItem = {
        id: Date.now().toString(),
        url: result,
        prompt: prompt || "智能场景合成",
        timestamp: Date.now(),
      };
      setHistory(prev => [newHistoryItem, ...prev]);
    } catch (err: any) {
      setError(`处理失败: ${err.message || '未知错误'}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClear = () => {
    setRoomImage(null);
    setFurnitureImage(null);
    setResultImage(null);
    setPrompt('');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-morphism px-6 py-4 shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-indigo-200">
              H
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-800">家境 AI</h1>
              <p className="text-xs text-slate-500 font-medium">智能家居场景合成平台</p>
            </div>
          </div>
          <button 
            onClick={handleClear}
            className="text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors"
          >
            重置画板
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Sidebar - Controls */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <span className="w-1.5 h-6 bg-indigo-500 rounded-full"></span>
              素材上传
            </h2>
            
            <div className="space-y-4">
              {/* Room Upload */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">1. 房间/户型照片 (背景)</label>
                <div 
                  onClick={() => roomInputRef.current?.click()}
                  className={`relative group cursor-pointer border-2 border-dashed rounded-xl overflow-hidden transition-all h-40 flex flex-col items-center justify-center ${roomImage ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 hover:border-indigo-400 bg-slate-50'}`}
                >
                  {roomImage ? (
                    <>
                      <img src={roomImage.url} className="absolute inset-0 w-full h-full object-cover opacity-80" alt="Room" />
                      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                        <span className="text-white text-xs font-bold">更换图片</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <svg className="w-8 h-8 text-slate-400 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span className="text-sm text-slate-500">点击上传房间全景或局部图</span>
                    </>
                  )}
                  <input type="file" ref={roomInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'room')} />
                </div>
              </div>

              {/* Furniture Upload */}
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">2. 家具/饰品照片 (素材)</label>
                <div 
                  onClick={() => furnitureInputRef.current?.click()}
                  className={`relative group cursor-pointer border-2 border-dashed rounded-xl overflow-hidden transition-all h-40 flex flex-col items-center justify-center ${furnitureImage ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 hover:border-indigo-400 bg-slate-50'}`}
                >
                  {furnitureImage ? (
                    <>
                      <img src={furnitureImage.url} className="absolute inset-0 w-full h-full object-cover opacity-80" alt="Furniture" />
                      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                        <span className="text-white text-xs font-bold">更换图片</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <svg className="w-8 h-8 text-slate-400 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      <span className="text-sm text-slate-500">上传你想摆放的家具照片</span>
                    </>
                  )}
                  <input type="file" ref={furnitureInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e, 'furniture')} />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <span className="w-1.5 h-6 bg-teal-500 rounded-full"></span>
              调整指令
            </h2>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="例如：将沙发靠窗摆放，光线调暗一点，添加一些温馨的绿植..."
              className="w-full h-32 p-4 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none bg-slate-50 transition-all"
            />
            <button
              onClick={() => handleSubmit()}
              disabled={isProcessing || !roomImage}
              className={`w-full mt-4 py-4 rounded-xl font-bold text-white transition-all shadow-lg ${isProcessing || !roomImage ? 'bg-slate-300 cursor-not-allowed shadow-none' : 'bg-indigo-600 hover:bg-indigo-700 active:scale-95 shadow-indigo-100'}`}
            >
              {isProcessing ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  合成中...
                </span>
              ) : '开始合成场景'}
            </button>
            {error && <p className="mt-3 text-sm text-red-500 font-medium text-center">{error}</p>}
          </div>
        </div>

        {/* Main Content - Result Preview */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white p-2 md:p-4 rounded-3xl shadow-lg border border-slate-200 min-h-[600px] flex flex-col">
            <div className="flex-1 relative bg-slate-100 rounded-2xl overflow-hidden flex items-center justify-center">
              {resultImage ? (
                <img src={resultImage} className="max-w-full max-h-full object-contain" alt="Result" />
              ) : isProcessing ? (
                <div className="text-center">
                  <div className="relative w-24 h-24 mx-auto mb-4">
                    <div className="absolute inset-0 border-4 border-indigo-100 rounded-full"></div>
                    <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
                  </div>
                  <p className="text-slate-500 font-medium">AI 正在根据您的要求进行室内设计...</p>
                </div>
              ) : (
                <div className="text-center p-8">
                  <div className="w-20 h-20 bg-slate-200 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-10 h-10 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-slate-700">预览区域</h3>
                  <p className="text-slate-500 max-w-sm mx-auto">请在左侧上传照片并点击“开始合成”按钮。AI 会在这里展示最终的家具摆放效果。</p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            {resultImage && (
              <div className="mt-4 flex flex-wrap gap-3 justify-center">
                <a 
                  href={resultImage} 
                  download="result.png"
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold shadow-md hover:bg-indigo-700 transition-all flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  保存高清图
                </a>
                <button 
                  onClick={() => {
                    setRoomImage({ url: resultImage, base64: resultImage.split(',')[1], mimeType: 'image/png' });
                    setPrompt('请进一步调整：');
                    setResultImage(null);
                  }}
                  className="px-6 py-2 bg-white text-slate-700 border border-slate-200 rounded-lg text-sm font-bold hover:bg-slate-50 transition-all flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                  在此基础上继续细化
                </button>
              </div>
            )}
          </div>

          {/* History */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <span className="w-1.5 h-6 bg-amber-500 rounded-full"></span>
              历史记录
            </h2>
            {history.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {history.map((item) => (
                  <div key={item.id} className="group relative aspect-square rounded-xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-all border border-slate-100">
                    <img src={item.url} className="w-full h-full object-cover transition-transform group-hover:scale-110" alt="History Item" />
                    <div 
                      onClick={() => setResultImage(item.url)}
                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                    >
                      <span className="text-white text-xs font-bold px-3 py-1 bg-black/20 rounded-full">查看</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center border-2 border-dashed border-slate-100 rounded-xl">
                <p className="text-slate-400 text-sm">暂无生成记录</p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 py-8 border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 text-center text-slate-400 text-sm font-medium">
          Powered by Gemini 2.5 Flash Image AI &middot; 专业级室内设计合成工具
        </div>
      </footer>
    </div>
  );
};

export default App;
