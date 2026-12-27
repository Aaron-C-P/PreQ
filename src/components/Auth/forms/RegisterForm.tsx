import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../../../services/auth.service';
import InputField from '../../common/InputField';

const FIELDS = [
  ['firstName', 'First name', 'text'],
  ['lastName', 'Last name', 'text'],
  ['phoneNumber', 'Phone number', 'tel'],
  ['email', 'Email', 'email'],
  ['password', 'Password', 'password'],
] as const;

const RegisterForm: React.FC = () => {
  const [form, setForm] = useState({ firstName: '', lastName: '', phoneNumber: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await authService.register(form);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-center text-2xl font-extrabold text-gray-900 dark:text-white">Create your account</h2>
      {error && <p role="alert" className="bg-red-50 dark:bg-red-950/50 border border-red-400 text-red-700 dark:text-red-300 px-4 py-3 rounded">{error}</p>}
      <form className="space-y-4" onSubmit={submit}>
        {FIELDS.map(([name, label, type]) => (
          <InputField key={name} label={label} name={name} type={type} value={form[name]} required
            onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
        ))}
        <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-50">Sign up</button>
      </form>
      <p className="text-sm text-center">
        <Link to="/login" className="font-medium text-blue-600 dark:text-blue-400">Already have an account? Sign in</Link>
      </p>
    </div>
  );
};

export default RegisterForm;
