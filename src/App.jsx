import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  ChefHat,
  Clock,
  Copy,
  Download,
  Leaf,
  LogOut,
  Mail,
  Mic,
  ShieldCheck,
  Sparkles,
  StopCircle,
  Trash2,
  Volume2,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from './lib/supabase';

const mealTypes = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

function LoadingScreen() {
  return (
    <div className="min-h-screen grid place-items-center bg-stone-950 text-emerald-100">
      <div className="flex items-center gap-3 text-sm font-medium">
        <Sparkles className="h-5 w-5 animate-pulse" />
        Opening your pantry…
      </div>
    </div>
  );
}

function LandingPage() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  const handleSignIn = async (event) => {
    event.preventDefault();

    if (!isSupabaseConfigured) {
      setStatus('error');
      setMessage('Authentication is not configured yet. Add the Supabase environment variables to continue.');
      return;
    }

    setStatus('sending');
    setMessage('');
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        shouldCreateUser: true,
      },
    });

    if (error) {
      setStatus('error');
      setMessage(error.message);
      return;
    }

    setStatus('sent');
    setMessage(`A secure sign-in link is on its way to ${email.trim()}.`);
  };

  return (
    <div className="min-h-screen bg-[#f5f3ec] text-stone-900">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-emerald-950 text-emerald-100">
            <Leaf className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-lg font-semibold leading-none">Ambient Pantry</p>
            <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-800">Whole-food, plant-based</p>
          </div>
        </div>
        <a className="text-sm font-semibold text-stone-600 hover:text-emerald-900" href="#sign-in">Sign in</a>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-8 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-20">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-900/15 bg-white/70 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-emerald-900">
              <Sparkles className="h-3.5 w-3.5" />
              Dinner from what you already have
            </div>
            <h1 className="font-display max-w-3xl text-5xl font-semibold leading-[0.98] tracking-tight text-emerald-950 sm:text-6xl lg:text-7xl">
              Speak your pantry.<br />Cook something good.
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-stone-600">
              Turn the ingredients in your kitchen into practical, oil-free, whole-food plant-based recipes—with less planning and less waste.
            </p>

            <form id="sign-in" onSubmit={handleSignIn} className="mt-9 max-w-xl rounded-3xl bg-white p-3 shadow-[0_18px_60px_rgba(39,58,45,0.12)] ring-1 ring-stone-900/5 sm:flex">
              <label className="sr-only" htmlFor="email">Email address</label>
              <div className="flex min-w-0 flex-1 items-center gap-3 px-3">
                <Mail className="h-5 w-5 shrink-0 text-stone-400" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="min-h-12 w-full bg-transparent text-base outline-none placeholder:text-stone-400"
                />
              </div>
              <button
                type="submit"
                disabled={status === 'sending'}
                className="mt-2 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-950 px-5 font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60 sm:mt-0 sm:w-auto"
              >
                {status === 'sending' ? 'Sending…' : 'Email me a magic link'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {message && (
              <div className={`mt-4 flex max-w-xl items-start gap-2 rounded-2xl px-4 py-3 text-sm ${status === 'sent' ? 'bg-emerald-100 text-emerald-900' : 'bg-red-50 text-red-800'}`} role="status">
                {status === 'sent' ? <Check className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                <span>{message}</span>
              </div>
            )}

            <p className="mt-4 flex items-center gap-2 text-xs text-stone-500">
              <ShieldCheck className="h-4 w-4" />
              Passwordless access. No password to remember.
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute -left-6 top-10 h-32 w-32 rounded-full bg-lime-300/50 blur-3xl" />
            <div className="absolute -right-6 bottom-10 h-40 w-40 rounded-full bg-amber-200/70 blur-3xl" />
            <div className="relative rotate-1 rounded-[2.25rem] bg-emerald-950 p-6 text-white shadow-2xl sm:p-8">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-100">Tonight’s idea</span>
                <ChefHat className="h-6 w-6 text-lime-300" />
              </div>
              <p className="mt-12 font-display text-3xl font-semibold leading-tight">Smoky sweet potato & black bean bowls</p>
              <p className="mt-4 text-sm leading-6 text-emerald-100/75">Built around fiber-rich staples, bright greens, and a creamy oil-free lime dressing.</p>
              <div className="mt-8 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/10 p-4"><Clock className="mb-3 h-5 w-5 text-lime-300" /><p className="text-sm font-semibold">30 minutes</p></div>
                <div className="rounded-2xl bg-white/10 p-4"><Leaf className="mb-3 h-5 w-5 text-lime-300" /><p className="text-sm font-semibold">Oil-free</p></div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-stone-900/10 bg-white/55">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 sm:grid-cols-3 sm:px-8">
            {[
              ['01', 'Say what you have', 'Use your voice or type a quick list of ingredients.'],
              ['02', 'Choose the moment', 'Pick breakfast, lunch, dinner, or a snack.'],
              ['03', 'Keep the good ones', 'Every generated recipe is saved privately to your account.'],
            ].map(([number, title, description]) => (
              <div key={number} className="flex gap-4">
                <span className="font-display text-2xl text-emerald-700">{number}</span>
                <div><h2 className="font-semibold text-emerald-950">{title}</h2><p className="mt-1 text-sm leading-6 text-stone-600">{description}</p></div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

function RecipeCard({ recipe, onCopy, onDownload, copied, recipeCardRef }) {
  if (!recipe) return null;

  return (
    <article ref={recipeCardRef} className="overflow-hidden rounded-[2rem] border border-emerald-950/10 bg-white shadow-[0_20px_70px_rgba(31,54,41,0.09)]">
      <div className="bg-emerald-950 p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-2xl">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-lime-300">Your pantry, transformed</p>
            <h2 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">{recipe.title}</h2>
            <p className="mt-3 leading-7 text-emerald-100/80">{recipe.description}</p>
          </div>
          <div className="flex gap-2 text-sm">
            <span className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-2"><Clock className="h-4 w-4" />{recipe.time}</span>
            <span className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-2"><Leaf className="h-4 w-4" />{recipe.calories}</span>
          </div>
        </div>
      </div>

      <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[0.85fr_1.15fr]">
        <div>
          <h3 className="font-display text-2xl font-semibold text-emerald-950">Ingredients</h3>
          <ul className="mt-5 space-y-3">
            {recipe.ingredients?.map((ingredient, index) => (
              <li key={`${ingredient}-${index}`} className="flex gap-3 text-sm leading-6 text-stone-600">
                <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-lime-500" />{ingredient}
              </li>
            ))}
          </ul>

          <div className="mt-7 rounded-2xl border border-sky-100 bg-sky-50 p-4">
            <h4 className="flex items-center gap-2 text-sm font-bold text-sky-950"><Sparkles className="h-4 w-4" />Nutrition context</h4>
            <p className="mt-2 text-sm leading-6 text-sky-900/75">{recipe.insulin_insight}</p>
          </div>
        </div>

        <div>
          <h3 className="font-display text-2xl font-semibold text-emerald-950">Method</h3>
          <ol className="mt-5 space-y-5">
            {recipe.instructions?.map((step, index) => (
              <li key={`${step}-${index}`} className="flex gap-4 text-stone-600">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-900">{index + 1}</span>
                <p className="pt-1 text-sm leading-6">{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 border-t border-stone-100 px-6 py-5 sm:px-8">
        <button onClick={onCopy} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-stone-100 px-5 text-sm font-semibold text-stone-700 hover:bg-stone-200">
          <Copy className="h-4 w-4" />{copied ? 'Copied' : 'Copy recipe'}
        </button>
        <button onClick={onDownload} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-emerald-100 px-5 text-sm font-semibold text-emerald-900 hover:bg-emerald-200">
          <Download className="h-4 w-4" />Download PDF
        </button>
      </div>
    </article>
  );
}

function PantryApp({ session }) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [mealType, setMealType] = useState('Dinner');
  const [recipe, setRecipe] = useState(null);
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [remaining, setRemaining] = useState(null);
  const recognitionRef = useRef(null);
  const recipeCardRef = useRef(null);

  const loadRecipes = async () => {
    setHistoryLoading(true);
    const { data, error: loadError } = await supabase
      .from('recipes')
      .select('id, title, meal_type, content, created_at')
      .order('created_at', { ascending: false })
      .limit(24);

    if (loadError) setError('Your recipe history could not be loaded. Check that the database migration has been applied.');
    else setRecipes(data || []);
    setHistoryLoading(false);
  };

  useEffect(() => {
    loadRecipes();
  }, []);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return undefined;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.onresult = (event) => {
      let finalText = '';
      let interimText = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        if (event.results[index].isFinal) finalText += `${event.results[index][0].transcript} `;
        else interimText += event.results[index][0].transcript;
      }
      if (finalText) setTranscript((current) => `${current} ${finalText}`.trim());
      setInterimTranscript(interimText);
    };
    recognition.onerror = () => {
      setIsListening(false);
      setInterimTranscript('');
      setError('Voice input stopped unexpectedly. You can continue by typing your ingredients.');
    };
    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
    };
    recognitionRef.current = recognition;

    return () => recognition.abort();
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      setError('Voice input is not supported in this browser. Try Chrome or Edge, or type your ingredients.');
      return;
    }
    setError('');
    if (isListening) recognitionRef.current.stop();
    else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch {
        setError('The microphone is already starting. Please try again in a moment.');
      }
    }
  };

  const generateRecipe = async () => {
    if (!transcript.trim()) {
      setError('Add at least one ingredient before generating a recipe.');
      return;
    }

    setLoading(true);
    setError('');
    const { data: sessionData } = await supabase.auth.getSession();

    try {
      const response = await fetch('/api/generate-recipe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionData.session?.access_token || session.access_token}`,
        },
        body: JSON.stringify({ ingredients: transcript.trim(), mealType }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'The recipe could not be generated. Please try again.');

      setRecipe(payload.recipe);
      setRemaining(payload.remaining ?? null);
      if (payload.savedRecipe) setRecipes((current) => [payload.savedRecipe, ...current]);
      setTimeout(() => recipeCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    } catch (generateError) {
      setError(generateError.message);
    } finally {
      setLoading(false);
    }
  };

  const deleteRecipe = async (id) => {
    const { error: deleteError } = await supabase.from('recipes').delete().eq('id', id);
    if (deleteError) setError('That recipe could not be deleted. Please try again.');
    else setRecipes((current) => current.filter((item) => item.id !== id));
  };

  const formatRecipe = () => {
    if (!recipe) return '';
    return `${recipe.title}\n\n${recipe.description}\n\nIngredients\n${recipe.ingredients.map((item) => `• ${item}`).join('\n')}\n\nMethod\n${recipe.instructions.map((item, index) => `${index + 1}. ${item}`).join('\n')}\n\nNutrition context\n${recipe.insulin_insight}`;
  };

  const copyRecipe = async () => {
    await navigator.clipboard.writeText(formatRecipe());
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const downloadPdf = async () => {
    if (!recipeCardRef.current) return;
    const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
      import('html2canvas'),
      import('jspdf'),
    ]);
    const canvas = await html2canvas(recipeCardRef.current, { scale: 1.5, backgroundColor: '#ffffff' });
    const image = canvas.toDataURL('image/jpeg', 0.92);
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imageHeight = (canvas.height * pageWidth) / canvas.width;
    let position = 0;
    let remainingHeight = imageHeight;

    pdf.addImage(image, 'JPEG', 0, position, pageWidth, imageHeight);
    remainingHeight -= pageHeight;
    while (remainingHeight > 0) {
      position -= pageHeight;
      pdf.addPage();
      pdf.addImage(image, 'JPEG', 0, position, pageWidth, imageHeight);
      remainingHeight -= pageHeight;
    }
    pdf.save(`${recipe.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.pdf`);
  };

  return (
    <div className="min-h-screen bg-[#f5f3ec] text-stone-900">
      <header className="sticky top-0 z-30 border-b border-stone-900/10 bg-[#f5f3ec]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-emerald-950 text-lime-300"><Leaf className="h-5 w-5" /></div>
            <div><p className="font-display text-lg font-semibold leading-none text-emerald-950">Ambient Pantry</p><p className="mt-1 hidden text-xs text-stone-500 sm:block">Designed for oil-free, whole-food cooking</p></div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden max-w-56 truncate text-xs text-stone-500 sm:block">{session.user.email}</span>
            <button onClick={() => supabase.auth.signOut()} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-stone-300 px-4 text-sm font-semibold hover:bg-white" aria-label="Sign out">
              <LogOut className="h-4 w-4" /><span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-7 px-4 py-7 sm:px-7 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-7">
          <section className="overflow-hidden rounded-[2rem] bg-white shadow-[0_20px_70px_rgba(31,54,41,0.08)] ring-1 ring-stone-900/5">
            <div className="border-b border-stone-100 p-6 sm:p-8">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">Start with what’s here</p>
              <h1 className="mt-2 font-display text-3xl font-semibold text-emerald-950 sm:text-4xl">What’s in your kitchen?</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500">Say or type your ingredients. Quantities are helpful, but not required.</p>
            </div>

            <div className="p-6 sm:p-8">
              <div className="relative">
                <label className="sr-only" htmlFor="ingredients">Ingredients</label>
                <textarea
                  id="ingredients"
                  value={transcript}
                  onChange={(event) => setTranscript(event.target.value)}
                  placeholder="For example: two sweet potatoes, a can of black beans, kale, brown rice, and limes…"
                  className="min-h-36 w-full resize-y rounded-3xl border-2 border-stone-200 bg-stone-50 p-5 pr-20 text-base leading-7 outline-none transition placeholder:text-stone-400 focus:border-emerald-700 focus:bg-white"
                  maxLength={1000}
                />
                <button
                  onClick={toggleListening}
                  className={`absolute bottom-4 right-4 grid h-14 w-14 place-items-center rounded-full text-white shadow-lg transition hover:scale-105 ${isListening ? 'bg-red-500 shadow-red-200' : 'bg-emerald-900 shadow-emerald-200'}`}
                  aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                >
                  {isListening ? <StopCircle className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
                </button>
              </div>
              {(isListening || interimTranscript) && <p className="mt-2 flex items-center gap-2 text-sm font-medium text-red-600"><Volume2 className="h-4 w-4 animate-pulse" />Listening{interimTranscript ? `: ${interimTranscript}` : '…'}</p>}

              <fieldset className="mt-6">
                <legend className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-stone-500">Make it for</legend>
                <div className="flex flex-wrap gap-2">
                  {mealTypes.map((type) => (
                    <button key={type} type="button" onClick={() => setMealType(type)} className={`min-h-11 rounded-full px-5 text-sm font-semibold transition ${mealType === type ? 'bg-emerald-950 text-white' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'}`}>{type}</button>
                  ))}
                </div>
              </fieldset>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button
                  onClick={generateRecipe}
                  disabled={loading || !transcript.trim()}
                  className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-lime-400 px-7 font-bold text-emerald-950 shadow-[0_10px_30px_rgba(163,230,53,0.25)] transition hover:bg-lime-300 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Sparkles className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} />
                  {loading ? 'Creating your recipe…' : 'Create my recipe'}
                </button>
                {remaining !== null && <p className="text-xs text-stone-500">{remaining} of 10 generations remaining today</p>}
              </div>

              {error && <div className="mt-5 flex items-start gap-2 rounded-2xl bg-red-50 p-4 text-sm text-red-800" role="alert"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>}
            </div>
          </section>

          <RecipeCard recipe={recipe} onCopy={copyRecipe} onDownload={downloadPdf} copied={copied} recipeCardRef={recipeCardRef} />

          <aside className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-xs leading-5 text-amber-950/75">
            <strong className="text-amber-950">Educational use only.</strong> Recipes and nutrition context are AI-generated and may contain errors. Check ingredients for allergies and dietary needs. This app does not provide medical advice or replace guidance from your clinician or registered dietitian.
          </aside>
        </div>

        <aside className="lg:sticky lg:top-24 lg:h-[calc(100vh-7rem)]">
          <div className="flex h-full flex-col overflow-hidden rounded-[2rem] border border-stone-200 bg-white">
            <div className="flex items-center justify-between border-b border-stone-100 p-5">
              <div><p className="text-xs font-bold uppercase tracking-[0.17em] text-emerald-700">Private library</p><h2 className="mt-1 font-display text-2xl font-semibold text-emerald-950">My recipes</h2></div>
              <BookOpen className="h-5 w-5 text-stone-400" />
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {historyLoading && <p className="p-3 text-sm text-stone-400">Loading recipes…</p>}
              {!historyLoading && recipes.length === 0 && (
                <div className="rounded-2xl bg-stone-50 p-5 text-center"><ChefHat className="mx-auto h-7 w-7 text-stone-300" /><p className="mt-3 text-sm font-semibold text-stone-600">Your first recipe will appear here.</p></div>
              )}
              {recipes.map((item) => (
                <div key={item.id} className="group rounded-2xl border border-stone-100 p-4 transition hover:border-emerald-200 hover:bg-emerald-50/40">
                  <button onClick={() => setRecipe(item.content)} className="w-full text-left">
                    <p className="line-clamp-2 font-semibold leading-5 text-emerald-950">{item.title}</p>
                    <p className="mt-2 text-xs text-stone-400">{item.meal_type} · {new Date(item.created_at).toLocaleDateString()}</p>
                  </button>
                  <button onClick={() => deleteRecipe(item.id)} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-stone-400 hover:text-red-600" aria-label={`Delete ${item.title}`}><Trash2 className="h-3.5 w-3.5" />Delete</button>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (loading) return <LoadingScreen />;
  return session ? <PantryApp session={session} /> : <LandingPage />;
}
