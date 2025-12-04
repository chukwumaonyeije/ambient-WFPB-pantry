import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, ChefHat, Leaf, Clock, AlertCircle, Sparkles, Volume2, StopCircle, Share2, Download, Copy } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const GoogleGeminiAPI = {
  generateContent: async (apiKey, prompt) => {
    try {
      console.log("[Gemini] Sending request with prompt length:", prompt.length);
      const requestBody = {
        contents: [{
          parts: [{ text: prompt }]
        }],
        generationConfig: {
          temperature: 0.2,
          topK: 1,
          topP: 1,
          maxOutputTokens: 2048,
          responseMimeType: "application/json",
          responseSchema: {
            type: "object",
            properties: {
              title: { type: "string" },
              time: { type: "string" },
              description: { type: "string" },
              calories: { type: "string" },
              ingredients: { type: "array", items: { type: "string" } },
              instructions: { type: "array", items: { type: "string" } },
              insulin_insight: { type: "string" }
            },
            required: ["title","time","ingredients","instructions","insulin_insight","calories"]
          }
        }
      };
      
      console.log("[Gemini] Request body:", JSON.stringify(requestBody, null, 2));
      
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody)
        }
      );
      
      console.log("[Gemini] Response status:", response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error("[Gemini] HTTP Error response:", errorText);
        try {
          const errorData = JSON.parse(errorText);
          throw new Error(`HTTP ${response.status}: ${errorData.error?.message || errorText}`);
        } catch (e) {
          throw new Error(`HTTP ${response.status}: ${errorText}`);
        }
      }
      
      const data = await response.json();
      console.log("[Gemini] Full response:", JSON.stringify(data, null, 2));
      
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      console.log("[Gemini] Extracted text:", text);

      if (!text) {
        console.error("[Gemini] No text in response:", data);
        throw new Error("No response text from Gemini");
      }

      // First attempt: direct JSON parse (expected when responseMimeType is application/json)
      try {
        const parsed = JSON.parse(text);
        console.log("[Gemini] Parsed JSON via direct parse:", parsed);
        return parsed;
      } catch {}

      // Fallback: Extract JSON from text (in case of extra formatting)
      let jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        const codeBlock = text.match(/```(?:json)?\n?([\s\S]*?)```/i);
        if (codeBlock && codeBlock[1]) jsonMatch = [codeBlock[1]];
      }

      if (!jsonMatch) {
        console.warn("[Gemini] No JSON found anywhere. Attempting automatic repair with a follow-up call.");
        // Retry: ask Gemini to convert its own text into strict JSON
        const repairPrompt = `Convert the following text into EXACTLY this JSON structure with valid JSON only:\n\nSchema fields: title (string), time (string), calories (string), description (string), ingredients (array of strings), instructions (array of strings), insulin_insight (string).\n\nText:\n${text}`;
        const repairReq = {
          contents: [{ parts: [{ text: repairPrompt }] }],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: 1024,
            responseMimeType: "application/json"
          }
        };

        const repairResp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
          { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(repairReq) }
        );
        const repairData = await repairResp.json();
        const repairText = repairData.candidates?.[0]?.content?.parts?.[0]?.text;
        if (repairText) {
          try {
            const repaired = JSON.parse(repairText);
            console.log("[Gemini] Repaired JSON parsed successfully.", repaired);
            return repaired;
          } catch {}
        }

        console.error("[Gemini] Repair attempt failed. Raw text was:", text);
        throw new Error("No JSON object found in Gemini response");
      }

      try {
        const parsed = JSON.parse(jsonMatch[0]);
        console.log("[Gemini] Successfully parsed JSON (fallback):", parsed);
        return parsed;
      } catch (parseError) {
        console.warn("[Gemini] JSON parse error, attempting common fixes:", parseError.message);
        let fixedJson = jsonMatch[0]
          .replace(/,\s*}/g, '}')
          .replace(/,\s*]/g, ']')
          .replace(/\r?\n/g, '\n')
          .replace(/[\u201C\u201D\u2018\u2019]/g, '\"')
          .replace(/'(.*?)'/g, '"$1"');
        try {
          const fixed = JSON.parse(fixedJson);
          console.log("[Gemini] Parsed after fixes.", fixed);
          return fixed;
        } catch (e) {
          console.warn("[Gemini] Could not parse JSON even after fixes. Trying repair call...");
          // Final attempt: repair call using cleaned candidate
          const repairPrompt2 = `Fix and return VALID JSON only (no extra text). Expect keys: title, time, calories, description, ingredients, instructions, insulin_insight.\n\nPossibly malformed JSON:\n${jsonMatch[0]}`;
          const repairReq2 = {
            contents: [{ parts: [{ text: repairPrompt2 }] }],
            generationConfig: {
              temperature: 0,
              maxOutputTokens: 1024,
              responseMimeType: "application/json"
            }
          };
          const repairResp2 = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
            { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(repairReq2) }
          );
          const repairData2 = await repairResp2.json();
          const repairText2 = repairData2.candidates?.[0]?.content?.parts?.[0]?.text;
          try {
            const repaired2 = JSON.parse(repairText2);
            console.log("[Gemini] Repaired after fixes.", repaired2);
            return repaired2;
          } catch {
            throw new Error("Could not parse JSON from Gemini response");
          }
        }
      }
    } catch (error) {
      console.error("[Gemini] Final error:", error.message);
      throw error;
    }
  },
};

export default function App() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mealType, setMealType] = useState("");
  const [showMealTypeDialog, setShowMealTypeDialog] = useState(false);
  const [copied, setCopied] = useState(false);
  const recognitionRef = useRef(null);
  const recipeCardRef = useRef(null);
  
  // Initialize Speech Recognition
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        
        if (finalTranscript || interimTranscript) {
             setTranscript(prev => finalTranscript || interimTranscript);
        }
      };

      recognitionRef.current.onerror = (event) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
      };
      
      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    } else {
      setError("Web Speech API is not supported in this browser. Please use Chrome/Edge or type manually.");
    }
  }, []);

  useEffect(() => {
    // Check for recipe data in URL on initial load
    const params = new URLSearchParams(window.location.search);
    const recipeData = params.get('recipe');
    if (recipeData) {
      try {
        const decodedRecipe = JSON.parse(atob(recipeData));
        setRecipe(decodedRecipe);
      } catch (e) {
        console.error("Failed to parse recipe from URL", e);
        setError("Could not load the shared recipe link.");
      }
    }
  }, []);

  const generateShareLink = () => {
    if (!recipe) return '';
    const encoded = btoa(JSON.stringify(recipe));
    return `${window.location.origin}${window.location.pathname}?recipe=${encoded}`;
  };

  const handleShare = async () => {
    const shareLink = generateShareLink();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `WFPB Recipe: ${recipe.title}`,
          text: `Check out this oil-free plant-based recipe I just created!`,
          url: shareLink,
        });
      } catch (error) {
        console.error('Error sharing', error);
      }
    } else {
      navigator.clipboard.writeText(shareLink).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  const handleDownloadPdf = () => {
    if (!recipeCardRef.current) return;

    html2canvas(recipeCardRef.current, { scale: 2 }).then((canvas) => {
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'pt',
        format: 'a4'
      });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const canvasWidth = canvas.width;
      const canvasHeight = canvas.height;
      const ratio = canvasWidth / canvasHeight;
      const width = pdfWidth;
      const height = width / ratio;
      
      let yPos = 20;
      if(height < pdfHeight) {
        yPos = (pdfHeight - height) / 2;
      }

      pdf.addImage(imgData, 'PNG', 0, yPos, width, height);
      pdf.save(`${recipe.title.replace(/\s+/g, '-').toLowerCase()}.pdf`);
    });
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setTranscript("");
      setRecipe(null);
      setError("");
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const generateRecipe = async (mealTypeOverride = null) => {
    if (!transcript.trim()) {
      setError("Please record some ingredients first.");
      return;
    }

    const finalMealType = mealTypeOverride || mealType;

    setLoading(true);
    setError("");
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

    if (!apiKey) {
      setError("API key not configured. Please set VITE_GEMINI_API_KEY in your .env file.");
      setLoading(false);
      return;
    }

    const mealTypeHint = finalMealType ? `\nMeal type: ${finalMealType}` : '';

    const systemPrompt = `You are an expert strict Whole Food Plant-Based (WFPB) chef specializing in the 'Mastering Diabetes' protocol.

PROTOCOL RULES (MUST FOLLOW):
1. ABSOLUTELY NO OIL - no olive oil, coconut oil, or any added oils
2. Low fat - limit nuts and avocados unless user specified them
3. High fiber - emphasize whole grains, legumes, vegetables
4. Low Glycemic Index focus
5. 100% vegan ingredients only

TASK: Create a single-meal WFPB recipe using these ingredients: ${transcript}${mealTypeHint}

RESPOND WITH ONLY THIS JSON OBJECT (no other text before or after):
{
  "title": "Creative descriptive dish name",
  "time": "Prep and cook time in minutes",
  "calories": "Approximate total calories",
  "description": "One sentence describing the dish",
  "ingredients": ["quantity and ingredient name", "quantity and ingredient name", "quantity and ingredient name"],
  "instructions": ["Step 1", "Step 2", "Step 3", "Step 4"],
  "insulin_insight": "Why this meal helps with insulin sensitivity - mention fiber, absence of oil, and low glycemic load"
}`;

    try {
      console.log("[App] Starting recipe generation...");
      const result = await GoogleGeminiAPI.generateContent(apiKey, systemPrompt);
      if (result) {
        console.log("[App] Recipe generated successfully:", result);
        setRecipe(result);
        setShowMealTypeDialog(false);
      } else {
        console.error("[App] No result returned from Gemini");
        setError("Failed to generate recipe. Please try again.");
      }
    } catch (err) {
      console.error("[App] Error during recipe generation:", err);
      setError(`Error: ${err.message || 'Unknown error occurred'}. Please try again.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      {/* Header */}
      <header className="bg-emerald-700 text-white p-4 sm:p-6 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ChefHat className="h-7 w-7 sm:h-8 sm:w-8 text-emerald-200" />
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Ambient WFPB Pantry</h1>
              <p className="text-emerald-200 text-xs sm:text-sm">WFPB • Mastering Diabetes Protocol</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs bg-emerald-800 px-3 py-1 rounded-full border border-emerald-600">
            <Leaf className="h-3 w-3" />
            <span>Oil-Free Guaranteed</span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-6 sm:space-y-8">
        
        {/* Scribe / Input Section */}
        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-1 bg-slate-100 border-b border-slate-200 flex items-center gap-2 px-4 py-2">
            <Volume2 className="h-4 w-4 text-slate-500" />
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Audio Scribe Input</span>
          </div>
          
          <div className="p-6 flex flex-col items-center justify-center space-y-6">
            <div className="w-full text-center">
              <h2 className="text-base sm:text-lg font-medium text-slate-700 mb-1">What's in your kitchen, Dr. Onyeije?</h2>
              <p className="text-slate-500 text-xs sm:text-sm">Tap the mic and say: "I have sweet potatoes, black beans, and kale..."</p>
            </div>

            {/* Mic Button */}
            <button
              onClick={toggleListening}
              className={`
                relative group flex items-center justify-center h-24 w-24 rounded-full transition-all duration-300
                ${isListening ? 'bg-red-500 shadow-red-200' : 'bg-emerald-600 shadow-emerald-200'}
                shadow-xl hover:scale-105
              `}
            >
              {isListening && (
                <span className="absolute inset-0 rounded-full border-4 border-red-200 animate-ping"></span>
              )}
              {isListening ? (
                <StopCircle className="h-10 w-10 text-white" />
              ) : (
                <Mic className="h-10 w-10 text-white" />
              )}
            </button>

            {/* Transcript Display */}
            <div className="w-full relative">
              <textarea
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Transcribed text will appear here..."
                className="w-full p-3 sm:p-4 bg-slate-50 rounded-xl border-2 border-slate-200 focus:border-emerald-500 focus:ring-0 transition-all min-h-[100px] sm:min-h-[120px] resize-none text-base sm:text-lg text-slate-700 placeholder:text-slate-300"
              />
              {isListening && (
                 <div className="absolute bottom-4 right-4 flex items-center gap-2">
                   <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                    </span>
                   <span className="text-xs text-red-500 font-medium">Listening...</span>
                 </div>
              )}
            </div>

            {/* Generate Button */}
            <button
              onClick={() => setShowMealTypeDialog(true)}
              disabled={loading || !transcript}
              className="w-full sm:w-auto px-8 py-3 bg-slate-800 text-white rounded-full font-medium hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Sparkles className="h-5 w-5 animate-spin" />
                  <span>Designing Protocol...</span>
                </>
              ) : (
                <>
                  <ChefHat className="h-5 w-5" />
                  <span>Generate WFPB Recipe</span>
                </>
              )}
            </button>
            
            {error && (
              <div className="flex items-center gap-2 text-red-600 bg-red-50 px-4 py-2 rounded-lg text-sm max-w-md">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
            
            {/* Meal Type Dialog Modal */}
            {showMealTypeDialog && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full animate-in fade-in zoom-in-95 duration-300">
                  <h3 className="text-xl font-bold text-slate-800 mb-4">What type of meal would you like?</h3>
                  <p className="text-slate-600 text-sm mb-6">This helps me create a more tailored recipe</p>
                  
                  <div className="space-y-3 mb-6">
                    {['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Not Sure'].map((type) => (
                      <button
                        key={type}
                        onClick={async () => {
                          setShowMealTypeDialog(false);
                          setMealType(type === 'Not Sure' ? '' : type);
                          await generateRecipe(type === 'Not Sure' ? null : type);
                        }}
                        disabled={loading}
                        className="w-full px-4 py-3 border-2 border-emerald-200 rounded-xl text-slate-700 font-medium hover:bg-emerald-50 hover:border-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-left"
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                  
                  <button
                    onClick={() => setShowMealTypeDialog(false)}
                    className="w-full px-4 py-2 text-slate-600 hover:text-slate-800 transition-colors text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Recipe Output Section */}
        {recipe && (
          <section className="animate-in fade-in slide-in-from-bottom-4 duration-700" ref={recipeCardRef}>
            <div className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
              {/* Recipe Header */}
              <div className="bg-emerald-50 p-4 sm:p-6 border-b border-emerald-100">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-serif text-emerald-900 mb-2">{recipe.title}</h2>
                    <p className="text-emerald-700 leading-relaxed max-w-prose">{recipe.description}</p>
                  </div>
                  <div className="flex flex-row sm:flex-col gap-2 min-w-[140px]">
                    <div className="flex items-center gap-2 text-emerald-800 bg-white/60 px-3 py-1.5 rounded-lg text-sm font-medium">
                      <Clock className="h-4 w-4" />
                      {recipe.time}
                    </div>
                    <div className="flex items-center gap-2 text-emerald-800 bg-white/60 px-3 py-1.5 rounded-lg text-sm font-medium">
                      <Leaf className="h-4 w-4" />
                      {recipe.calories}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-6 grid md:grid-cols-[1fr,1.5fr] gap-6 sm:gap-8">
                {/* Ingredients */}
                <div>
                  <h3 className="text-lg font-bold text-slate-800 mb-4 border-b pb-2 flex items-center gap-2">
                    <span className="bg-emerald-100 text-emerald-600 rounded-full p-1"><Leaf className="h-4 w-4" /></span>
                    Ingredients
                  </h3>
                  <ul className="space-y-3">
                    {recipe.ingredients.map((ing, i) => (
                      <li key={i} className="flex items-start gap-3 text-slate-600 text-sm leading-relaxed group">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 mt-2 shrink-0 group-hover:bg-emerald-600 transition-colors" />
                        {ing}
                      </li>
                    ))}
                  </ul>

                  {/* Share & Download Buttons */}
                  <div className="mt-6 flex flex-col sm:flex-row gap-3">
                    <button 
                      onClick={handleShare}
                      className="flex-1 w-full px-4 py-2.5 bg-slate-800 text-white rounded-full font-medium hover:bg-slate-700 transition-colors flex items-center justify-center gap-2 text-sm"
                    >
                      {copied ? <><Copy className="h-4 w-4"/> Copied Link!</> : <><Share2 className="h-4 w-4"/> Share Recipe</>}
                    </button>
                    <button 
                      onClick={handleDownloadPdf}
                      className="flex-1 w-full px-4 py-2.5 bg-emerald-600 text-white rounded-full font-medium hover:bg-emerald-500 transition-colors flex items-center justify-center gap-2 text-sm"
                    >
                      <Download className="h-4 w-4"/> Download PDF
                    </button>
                  </div>

                  {/* Medical Insight Box */}
                  <div className="mt-6 bg-blue-50 rounded-xl p-4 border border-blue-100">
                    <h4 className="text-blue-800 font-bold text-sm mb-2 flex items-center gap-2">
                      <Sparkles className="h-4 w-4" />
                      Insulin Sensitivity Note
                    </h4>
                    <p className="text-blue-700 text-sm italic leading-relaxed">
                      "{recipe.insulin_insight}"
                    </p>
                  </div>
                </div>

                {/* Instructions */}
                <div>
                  <h3 className="text-lg font-bold text-slate-800 mb-4 border-b pb-2 flex items-center gap-2">
                    <span className="bg-slate-100 text-slate-600 rounded-full p-1"><ChefHat className="h-4 w-4" /></span>
                    Instructions
                  </h3>
                  <div className="space-y-6">
                    {recipe.instructions.map((step, i) => (
                      <div key={i} className="flex gap-4">
                        <span className="flex-shrink-0 flex items-center justify-center h-8 w-8 rounded-full bg-slate-100 text-slate-600 font-bold text-sm border border-slate-200">
                          {i + 1}
                        </span>
                        <p className="text-slate-600 leading-relaxed pt-1">
                          {step}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

      </main>
    </div>
  );
}
