import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, ShieldCheck, User } from 'lucide-react';
import { LogoAmigaoPet } from './LogoAmigaoPet';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export function Header() {
  const { totalCount } = useCart();
  const { user, isStaff } = useAuth();
  const location = useLocation();

  const navLinks = [
    { to: '/', label: 'Início' },
    { to: '/loja', label: 'Loja' },
    { to: '/agendar', label: 'Serviços & Vet' },
    { to: '/blog', label: 'Blog & Leis' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FCFBF7]/95 backdrop-blur border-b border-[#E4F2EA]">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link to="/" className="shrink-0">
          <LogoAmigaoPet className="h-10 w-10" />
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => {
            const active = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[#E4F2EA] text-[#2F664C]'
                    : 'text-[#23302A]/80 hover:bg-[#F2F9F5] hover:text-[#23302A]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {isStaff && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFF2E8] text-[#DF8248] border border-[#FAD4B4] text-xs font-bold hover:bg-[#FFEBD9]"
            >
              <ShieldCheck className="w-4 h-4" />
              <span className="hidden sm:inline">Painel Admin</span>
            </Link>
          )}

          <Link
            to="/conta"
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#C5E3D2] text-xs font-semibold text-[#2F664C] hover:bg-[#F2F9F5]"
          >
            <User className="w-4 h-4" />
            <span>{user ? user.name.split(' ')[0] : 'Entrar'}</span>
          </Link>

          <Link
            to="/carrinho"
            className="relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#4E9A75] text-white text-xs font-bold shadow-sm hover:bg-[#3E8261] transition-colors"
            aria-label="Carrinho"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">Carrinho</span>
            {totalCount > 0 && (
              <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-[#F29F67] text-white text-[11px] font-extrabold">
                {totalCount}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
