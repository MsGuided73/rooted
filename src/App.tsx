import React, { useState, useEffect } from 'react';
import { BookOpen, Sparkles, Activity as ActivityIcon, Loader2, Copy, Check, ThumbsUp, ThumbsDown, History as HistoryIcon } from 'lucide-react';
import type { StudyGuideResponse, HistoryItem } from './types';

function CopyButton({ textToCopy }: { textToCopy: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors bg-slate-50 hover:bg-slate-100 border border-slate-200 px-2.5 py-1.5 rounded-lg shrink-0"
      title="Copy to clipboard"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

function FeedbackButtons({ type, content, age, topic }: { type: 'passage' | 'activity', content: any, age: number, topic: string }) {
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);

  const handleFeedback = async (vote: 'up' | 'down') => {
    if (feedback) return;
    setFeedback(vote);
    try {
      await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, feedback: vote, age, topic, content }),
      });
    } catch (err) {
      console.error('Failed to submit feedback', err);
    }
  };

  return (
    <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-100">
      <span className="text-xs text-slate-500 font-medium mr-1">Helpful?</span>
      <button
        onClick={() => handleFeedback('up')}
        disabled={feedback !== null}
        className={`p-1.5 rounded-md transition-colors ${feedback === 'up' ? 'bg-green-100 text-green-700' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50 disabled:opacity-50'}`}
        title="Thumbs up"
      >
        <ThumbsUp className="w-4 h-4" />
      </button>
      <button
        onClick={() => handleFeedback('down')}
        disabled={feedback !== null}
        className={`p-1.5 rounded-md transition-colors ${feedback === 'down' ? 'bg-red-100 text-red-700' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50 disabled:opacity-50'}`}
        title="Thumbs down"
      >
        <ThumbsDown className="w-4 h-4" />
      </button>
    </div>
  );
}

export default function App() {
  const [age, setAge] = useState<number>(14);
  const [topic, setTopic] = useState<string>('');
  const [currentQuery, setCurrentQuery] = useState<{ age: number, topic: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guide, setGuide] = useState<StudyGuideResponse | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem('rooted_history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse history', e);
      }
    }
  }, []);

  const saveToHistory = (newAge: number, newTopic: string, newGuide: StudyGuideResponse) => {
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      age: newAge,
      topic: newTopic,
      timestamp: Date.now(),
      guide: newGuide,
    };
    setHistory(prev => {
      const filtered = prev.filter(h => h.topic.toLowerCase() !== newTopic.toLowerCase());
      const updated = [newItem, ...filtered].slice(0, 5);
      localStorage.setItem('rooted_history', JSON.stringify(updated));
      return updated;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    setIsLoading(true);
    setError(null);
    setGuide(null);

    try {
      const response = await fetch('/api/study-guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ age, topic: topic.trim() }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate study guide');
      }

      const data: StudyGuideResponse = await response.json();
      setCurrentQuery({ age, topic: topic.trim() });
      setGuide(data);
      saveToHistory(age, topic.trim(), data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf9f7] text-slate-800 font-sans selection:bg-indigo-100 selection:text-indigo-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-indigo-600" />
            <h1 className="font-serif font-semibold text-xl tracking-tight text-slate-900">Rooted</h1>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        <div className="max-w-2xl mx-auto text-center mb-12">
          <h2 className="font-serif text-4xl md:text-5xl font-bold text-slate-900 mb-4">
            Ignite Your Bible Study
          </h2>
          <p className="text-lg text-slate-600">
            Enter an age group and a topic to instantly generate relevant scripture passages and engaging group activities tailored for your study.
          </p>
        </div>

        {/* Input Form */}
        <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8 mb-8">
          <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-4 items-end">
            <div className="w-full md:w-32 flex-shrink-0">
              <label htmlFor="age" className="block text-sm font-medium text-slate-700 mb-1.5">
                Target Age
              </label>
              <input
                id="age"
                type="number"
                min="5"
                max="100"
                value={age}
                onChange={(e) => setAge(parseInt(e.target.value) || 14)}
                className="block w-full rounded-xl border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition-all"
                required
              />
            </div>
            <div className="w-full flex-grow">
              <label htmlFor="topic" className="block text-sm font-medium text-slate-700 mb-1.5">
                Discussion Topic
              </label>
              <input
                id="topic"
                type="text"
                placeholder="e.g., Anxiety, Friendship, Forgiveness..."
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="block w-full rounded-xl border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition-all"
                required
              />
            </div>
            <button
              type="submit"
              disabled={isLoading || !topic.trim()}
              className="w-full md:w-auto flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-8 py-3 font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Sparkles className="w-5 h-5" />
              )}
              Generate
            </button>
          </form>
        </div>

        {/* History Section */}
        {history.length > 0 && (
          <div className="max-w-3xl mx-auto mb-12 flex flex-col items-center animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-500 mb-3">
              <HistoryIcon className="w-4 h-4" />
              <span>Recent Topics</span>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {history.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setAge(item.age);
                    setTopic(item.topic);
                    setCurrentQuery({ age: item.age, topic: item.topic });
                    setGuide(item.guide);
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-full text-sm text-slate-700 hover:border-indigo-300 hover:text-indigo-700 hover:bg-indigo-50 transition-all shadow-sm active:scale-95"
                >
                  <span className="font-medium">{item.topic}</span>
                  <span className="text-slate-400 text-xs">· {item.age}yo</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="max-w-3xl mx-auto mb-12 bg-red-50 text-red-700 p-4 rounded-xl border border-red-200">
            <p className="font-medium text-center">{error}</p>
          </div>
        )}

        {/* Results */}
        {guide && (
          <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-8 lg:gap-12 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
            
            {/* Passages Column */}
            <div className="space-y-6">
              <div className="flex items-center gap-3 border-b border-slate-200 pb-4 mb-6">
                <div className="bg-indigo-100 p-2 rounded-lg">
                  <BookOpen className="w-5 h-5 text-indigo-700" />
                </div>
                <h3 className="font-serif text-2xl font-semibold text-slate-900">Scripture Passages</h3>
              </div>
              
              <div className="space-y-6">
                {guide.passages.map((passage, idx) => (
                  <div key={idx} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
                    <div className="flex justify-between items-start gap-4 mb-2">
                      <h4 className="font-serif text-lg font-bold text-indigo-700">
                        {passage.reference}
                      </h4>
                      <CopyButton textToCopy={`${passage.reference}\n"${passage.text}"\n\nWhy it matters: ${passage.explanation}`} />
                    </div>
                    <p className="text-slate-800 italic mb-4 leading-relaxed">
                      "{passage.text}"
                    </p>
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                      <p className="text-sm text-slate-600 leading-relaxed">
                        <span className="font-semibold text-slate-700">Why it matters: </span>
                        {passage.explanation}
                      </p>
                    </div>
                    {currentQuery && (
                      <FeedbackButtons 
                        type="passage" 
                        content={passage} 
                        age={currentQuery.age} 
                        topic={currentQuery.topic} 
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Activities Column */}
            <div className="space-y-6">
              <div className="flex items-center gap-3 border-b border-slate-200 pb-4 mb-6">
                <div className="bg-amber-100 p-2 rounded-lg">
                  <ActivityIcon className="w-5 h-5 text-amber-700" />
                </div>
                <h3 className="font-serif text-2xl font-semibold text-slate-900">Group Activities</h3>
              </div>

              <div className="space-y-6">
                {guide.activities.map((activity, idx) => (
                  <div key={idx} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
                    <div className="flex justify-between items-start gap-3 mb-3">
                      <div>
                        <span className="inline-block bg-amber-100 text-amber-800 text-xs font-semibold px-2.5 py-1 rounded-md mb-2">
                          {activity.duration}
                        </span>
                        <h4 className="font-serif text-lg font-bold text-slate-900">
                          {activity.title}
                        </h4>
                      </div>
                      <CopyButton textToCopy={`${activity.title} (${activity.duration})\n\n${activity.description}`} />
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      {activity.description}
                    </p>
                    {currentQuery && (
                      <FeedbackButtons 
                        type="activity" 
                        content={activity} 
                        age={currentQuery.age} 
                        topic={currentQuery.topic} 
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
}
