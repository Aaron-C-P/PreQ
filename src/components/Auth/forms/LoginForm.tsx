import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../../../services/auth.service';
import InputField from '../../common/InputField';

/** One sign-in for everyone; the account's role decides where it lands. */
const LoginForm: React.FC<{ title?: string }> = ({ title = 'Sign in to your account' }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await authService.login(email, password);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-center text-2xl font-extrabold text-gray-900 dark:text-white">{title}</h2>
      {error && <p role="alert" className="bg-red-50 dark:bg-red-950/50 border border-red-400 text-red-700 dark:text-red-300 px-4 py-3 rounded">{error}</p>}
      <form className="space-y-4" onSubmit={submit}>
        <InputField label="Email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <InputField label="Password" name="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-50">Sign in</button>
      </form>
      <p className="text-sm text-center">
        <Link to="/signup" className="font-medium text-blue-600 dark:text-blue-400">Don't have an account? Sign up</Link>
      </p>
      {import.meta.env.MODE === 'demo' && (
        <p className="text-xs text-amber-700 dark:text-amber-300 text-center">
          Demo accounts: admin@demo.test, officer@demo.test, customer@demo.test. Password: demo1234
        </p>
      )}
    </div>
  );
};

export default LoginForm;
