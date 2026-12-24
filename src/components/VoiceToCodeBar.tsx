import { useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Sparkles } from 'lucide-react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

interface VoiceToCodeBarProps {
  languageName: string;
  languageId: string;
  functionName: string;
  onInsertCode: (snippet: string) => void;
}

function synthesizeLocalSnippet(prompt: string, languageId: string): string {
  const lower = prompt.toLowerCase();
  const isJs = languageId === 'js' || languageId === 'ts';

  if (/loop|iterate|each|sum/.test(lower)) {
    if (languageId === 'py') return 'for item in items:\n    total += item\n';
    if (languageId === 'rs') return 'let total: i32 = items.iter().sum();\n';
    if (languageId === 'go') return 'for _, item := range items {\n    total += item\n}\n';
    if (isJs) return 'const total = items.reduce((acc, item) => acc + item, 0);\n';
    return 'for (int i = 0; i < count; i++) {\n  total += items[i];\n}\n';
  }
  if (/if|check|guard|empty|zero|null/.test(lower)) {
    if (languageId === 'py') return 'if not items:\n    return 0\n';
    if (languageId === 'rs') return 'if items.is_empty() {\n    return None;\n}\n';
    if (languageId === 'go') return 'if len(items) == 0 {\n    return 0, errors.New("empty input")\n}\n';
    return 'if (!items || items.length === 0) {\n  return 0;\n}\n';
  }
  if (/filter|positive|above|greater/.test(lower)) {
    if (languageId === 'py') return '[x for x in items if x > 0]\n';
    if (languageId === 'rs') return 'items.iter().copied().filter(|&x| x > 0).collect::<Vec<_>>()\n';
    if (isJs) return 'items.filter((x) => x > 0)\n';
  }
  const commentPrefix = languageId === 'py' ? '# ' : '// ';
  return `${commentPrefix}${prompt.trim()}\n`;
}

export function VoiceToCodeBar({
  languageName,
  languageId,
  functionName,
  onInsertCode,
}: VoiceToCodeBarProps) {
  const [prompt, setPrompt] = useState('');
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  const toggleMic = () => {
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) {
      setStatusMsg('Voice mic is unavailable on this browser — type a plain-English instruction instead.');
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript ?? '';
        if (transcript) {
          setPrompt(transcript);
          setStatusMsg(`Heard: "${transcript}". Click Insert to generate ${languageName} code.`);
        }
      };
      recognition.onerror = () => {
        setListening(false);
        setStatusMsg('Could not capture audio. You can type your instruction directly.');
      };
      recognition.onend = () => {
        setListening(false);
      };
      recRef.current = recognition;
      recognition.start();
      setListening(true);
      setStatusMsg('Listening... describe what you want the code to do.');
    } catch {
      setListening(false);
      setStatusMsg('Microphone access was blocked.');
    }
  };

  const handleGenerate = async () => {
    const clean = prompt.trim();
    if (!clean || busy) return;
    setBusy(true);
    setStatusMsg(`Generating ${languageName} snippet...`);
    try {
      const res = await fetch('/api/voice-to-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruction: clean,
          languageName,
          functionName,
        }),
      });
      if (!res.ok) throw new Error('Fallback to local synthesizer');
      const data = (await res.json()) as { snippet?: string; explanation?: string };
      if (!data.snippet) throw new Error('Empty snippet');
      onInsertCode(`\n${data.snippet}\n`);
      setStatusMsg(data.explanation || `Inserted ${languageName} snippet.`);
      setPrompt('');
    } catch {
      const fallback = synthesizeLocalSnippet(clean, languageId);
      onInsertCode(`\n${fallback}`);
      setStatusMsg(`Inserted local ${languageName} starter snippet.`);
      setPrompt('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="px-3 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-indigo-50/60 dark:bg-indigo-950/25 space-y-1.5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleMic}
          aria-label={listening ? 'Stop voice dictation' : 'Start voice-to-code dictation'}
          aria-pressed={listening}
          className={`min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border transition-colors shrink-0 cursor-pointer ${
            listening
              ? 'bg-rose-600 border-rose-600 text-white animate-pulse'
              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/70 dark:hover:bg-slate-700'
          }`}
        >
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        <label htmlFor="voice-code-input" className="sr-only">
          Describe code in plain English for {languageName}
        </label>
        <input
          id="voice-code-input"
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void handleGenerate();
            }
          }}
          placeholder={`Speak or type: "loop over items and sum positives" (${languageName})`}
          className="flex-1 min-w-0 min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
        />

        <button
          type="button"
          disabled={!prompt.trim() || busy}
          onClick={() => void handleGenerate()}
          className="min-h-[38px] px-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          <span>Insert</span>
        </button>
      </div>
      {statusMsg && (
        <p role="status" aria-live="polite" className="text-[11px] text-indigo-800 dark:text-indigo-200 px-1">
          {statusMsg}
        </p>
      )}
    </div>
  );
}
