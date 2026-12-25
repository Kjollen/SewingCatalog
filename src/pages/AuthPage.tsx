import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import pb from '../lib/pocketbase';

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      if (isLogin) {
        await pb.collection('sewingcatalog_users').authWithPassword(email, password);
      } else {
        if (password !== passwordConfirm) {
          setError('Пароли не совпадают');
          return;
        }
        await pb.collection('sewingcatalog_users').create({
          email,
          password,
          passwordConfirm,
        });
        await pb.collection('sewingcatalog_users').authWithPassword(email, password);
      }
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Ошибка');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8">
        <h1 className="text-2xl font-bold text-center mb-6">SewingCatalog</h1>
        
        <div className="flex mb-6">
          <button
            onClick={() => setIsLogin(true)}
            className={`flex-1 py-2 ${isLogin ? 'bg-indigo-600 text-white' : 'bg-gray-200'}`}
          >
            Вход
          </button>
          <button
            onClick={() => setIsLogin(false)}
            className={`flex-1 py-2 ${!isLogin ? 'bg-indigo-600 text-white' : 'bg-gray-200'}`}
          >
            Регистрация
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-2 border rounded mb-3"
            required
          />
          <input
            type="password"
            placeholder="Пароль"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-2 border rounded mb-3"
            required
          />
          {!isLogin && (
            <input
              type="password"
              placeholder="Подтвердите пароль"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              className="w-full p-2 border rounded mb-3"
              required
            />
          )}
          {error && <p className="text-red-500 mb-3">{error}</p>}
          <button
            type="submit"
            className="w-full bg-indigo-600 text-white py-2 rounded hover:bg-indigo-700"
          >
            {isLogin ? 'Войти' : 'Зарегистрироваться'}
          </button>
        </form>
      </div>
    </div>
  );
}
