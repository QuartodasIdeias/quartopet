import { Link, useLocation } from 'react-router-dom';
import { Home, Store, CalendarHeart, BookOpen, User } from 'lucide-react';

export function BottomNav() {
  const location = useLocation();

  const items = [
    { to: '/', label: 'Início', icon: Home },
    { to: '/loja', label: 'Loja', icon: Store },
    { to: '/agendar', label: 'Agendar', icon: CalendarHeart },
    { to: '/blog', label: 'Blog', icon: BookOpen },
    { to: '/conta', label: 'Conta', icon: User },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-[#E4F2EA] px-2 py-1.5 flex items-center justify-around shadow-[0_-4px_20px_rgba(35,48,42,0.06)]">
      {items.map((item) => {
        const Icon = item.icon;
        const active = location.pathname === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            className={`flex flex-col items-center justify-center min-w-[58px] py-1 rounded-xl transition-colors ${
              active ? 'text-[#4E9A75] bg-[#F2F9F5]' : 'text-[#23302A]/65'
            }`}
          >
            <Icon className="w-5 h-5 mb-0.5" strokeWidth={active ? 2.4 : 1.9} />
            <span className="text-[11px] font-semibold">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
