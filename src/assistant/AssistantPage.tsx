import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { PaperAirplaneIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { api } from '../prequeue/api';
import Shell, { Alert } from '../prequeue/Shell';
import type { Advice } from '../../server/assist';
import { SUGGESTIONS } from './suggestions';

interface Turn { question: string; advice?: Advice }

const AssistantPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const end = useRef<HTMLDivElement>(null);

  const ask = useCallback(async (question: string) => {
    setBusy(true);
    setError('');
    setDraft('');
    setTurns((all) => [...all, { question }]);
    try {
      const advice = await api<Advice>('/assist', { question });
      setTurns((all) => all.map((t, i) => (i === all.length - 1 ? { ...t, advice } : t)));
    } catch (err) {
      setError((err as Error).message);
      setTurns((all) => all.slice(0, -1));
      setDraft(question);
    } finally {
      setBusy(false);
    }
  }, []);

  // A question typed on the home page arrives with the navigation; ask it once.
  const carried = (location.state as { question?: string } | null)?.question;
  useEffect(() => {
    if (!carried) return;
    navigate(location.pathname, { replace: true, state: null });
    ask(carried);
  }, [carried, ask, navigate, location.pathname]);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [turns]);

  return (
    <Shell title="Visit assistant" intro="Say what you need to do. It suggests where to queue and when.">
      <div className="space-y-3" aria-live="polite">
        {turns.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((text) => <button key={text} className="chip" onClick={() => ask(text)}>{text}</button>)}
          </div>
        )}
        {turns.map((turn, i) => (
          <React.Fragment key={i}>
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-blue-600 px-4 py-2 text-white animate-rise">{turn.question}</p>
            <div className="card w-fit max-w-[92%] rounded-bl-md p-4 space-y-3 animate-rise">
              {turn.advice ? (
                <>
                  <p className="text-gray-900 dark:text-slate-100">{turn.advice.answer}</p>
                  {turn.advice.branchId && (
                    <Link to={`/queue?branch=${turn.advice.branchId}&service=${turn.advice.serviceId}`} className="btn-primary">
                      Join this queue
                    </Link>
                  )}
                  <p className="flex items-center gap-1 text-xs text-gray-500 dark:text-slate-400">
                    <SparklesIcon className="h-3.5 w-3.5" />
                    {turn.advice.source === 'ai' ? 'Chosen by AI. Figures come from the live queue.' : 'Built-in smart matching. Figures come from the live queue.'}
                  </p>
                </>
              ) : <p className="animate-pulse text-gray-500">Checking the queues…</p>}
            </div>
          </React.Fragment>
        ))}
        <div ref={end} />
      </div>
      <Alert message={error} />
      <form className="card sticky bottom-20 md:bottom-4 flex gap-2 p-2"
        onSubmit={(e) => { e.preventDefault(); if (draft.trim() && !busy) ask(draft.trim()); }}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={300} aria-label="Your question"
          placeholder="e.g. cash a cheque near Half Way Tree" className="min-w-0 flex-1 rounded-xl !border-0 !bg-transparent px-3 outline-none" />
        <button className="btn-primary" disabled={busy || !draft.trim()} aria-label="Send"><PaperAirplaneIcon className="h-5 w-5" /></button>
      </form>
      <p className="text-xs text-gray-500 dark:text-slate-400">Do not type account numbers or other personal details. Sample branches only.</p>
    </Shell>
  );
};

export default AssistantPage;
