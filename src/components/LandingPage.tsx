import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRightIcon, ChartBarIcon, MapPinIcon, SparklesIcon, TicketIcon } from '@heroicons/react/24/outline';
import { SiteHeader } from '../prequeue/Shell';
import { SUGGESTIONS } from '../assistant/suggestions';

const STEPS = [
  { icon: TicketIcon, title: '1. Take a number', text: 'Pick a branch and service from your phone, even before it opens.' },
  { icon: ChartBarIcon, title: '2. Leave at the right time', text: 'Watch your place in line and an honest wait range.' },
  { icon: MapPinIcon, title: '3. Check in and be called', text: 'Enter the code shown inside the branch. Your screen says which counter.' },
];

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [question, setQuestion] = useState('');
  const ask = (text: string) => navigate('/assistant', { state: { question: text } });

  return (
    <div className="min-h-screen pb-24 md:pb-10">
      <SiteHeader />
      <main className="max-w-5xl mx-auto px-4">
        <section className="relative py-12 sm:py-20 text-center animate-rise">
          <div aria-hidden className="absolute inset-x-10 top-6 -z-10 h-64 rounded-full bg-gradient-to-r from-blue-400/30 via-fuchsia-400/20 to-sky-400/30 blur-3xl" />
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            Skip the wait,{' '}
            <span className="bg-gradient-to-r from-blue-600 to-fuchsia-500 bg-clip-text text-transparent">not your turn.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-gray-600 dark:text-slate-400">
            Join the line at a bank or service office from anywhere, and arrive when you are nearly up.
          </p>
          <form className="card mx-auto mt-8 flex max-w-xl items-center gap-2 p-2"
            onSubmit={(e) => { e.preventDefault(); if (question.trim()) ask(question); }}>
            <SparklesIcon className="ml-2 h-5 w-5 shrink-0 text-blue-500" />
            <input value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={300}
              aria-label="What do you need to do?" placeholder="What do you need to do today?"
              className="min-w-0 flex-1 !border-0 !bg-transparent outline-none" />
            <button className="btn-primary" aria-label="Ask"><ArrowRightIcon className="h-5 w-5" /></button>
          </form>
          <div className="mx-auto mt-3 flex max-w-2xl flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((text) => <button key={text} className="chip" onClick={() => ask(text)}>{text}</button>)}
          </div>
          <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
            <Link to="/queue" className="btn-primary text-lg">Join a queue now</Link>
            <Link to="/signup" className="btn-secondary text-lg">Create an account</Link>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-5">
              <Icon className="h-7 w-7 text-blue-600 dark:text-blue-400" />
              <h2 className="mt-3 font-semibold text-gray-900 dark:text-white">{title}</h2>
              <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">{text}</p>
            </div>
          ))}
        </section>

        <footer className="mt-10 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-gray-500 dark:text-slate-400">
          <Link to="/admin/login" className="hover:underline">Admin login</Link>
          <Link to="/cso/login" className="hover:underline">Officer login</Link>
          <span>Demonstration with made-up sample branches.</span>
        </footer>
      </main>
    </div>
  );
};

export default LandingPage;
