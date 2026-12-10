import React, { useState } from 'react';
import { Lock, AlertCircle, ShieldCheck } from 'lucide-react';

const AUTH_STORAGE_KEY = 'ecommerce_analytics_auth';

interface LoginGateProps {
  expectedPassword: string;
  onLoginSuccess: () => void;
}

export const LoginGate: React.FC<LoginGateProps> = ({ expectedPassword, onLoginSuccess }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = password.trim();
    if (!trimmed) {
      setError('请输入访问密码');
      return;
    }

    if (trimmed === expectedPassword) {
      sessionStorage.setItem(AUTH_STORAGE_KEY, 'true');
      setPassword('');
      setError(null);
      onLoginSuccess();
    } else {
      setError('密码错误，请重试');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-bold text-slate-900 tracking-tight">
            电商多平台数据汇总及分析表
          </h1>
          <p className="text-xs text-slate-500">
            内部商业数据受保护，请输入访问密码以继续
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="access-password" className="block text-xs font-medium text-slate-700">
              访问密码
            </label>
            <input
              id="access-password"
              type="password"
              autoFocus
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="请输入访问密码"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 p-2.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2 px-4 text-sm font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors"
          >
            登录
          </button>
        </form>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>当前标签页有效，关闭标签页后自动退出</span>
        </div>
      </div>
    </div>
  );
};
