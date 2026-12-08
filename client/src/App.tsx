import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { DemoBanner } from './components/DemoBanner';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { ChatbotWidget } from './components/ChatbotWidget';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { CartCheckoutPage } from './pages/CartCheckoutPage';
import { BookingPage } from './pages/BookingPage';
import { BlogPage } from './pages/BlogPage';
import { AccountPage } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <div className="min-h-screen flex flex-col bg-[#FCFBF7]">
            <DemoBanner />
            <Header />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/loja" element={<ShopPage />} />
                <Route path="/carrinho" element={<CartCheckoutPage />} />
                <Route path="/agendar" element={<BookingPage />} />
                <Route path="/blog" element={<BlogPage />} />
                <Route path="/conta" element={<AccountPage />} />
                <Route path="/admin" element={<AdminPage />} />
              </Routes>
            </main>
            <footer className="hidden md:block border-t border-[#E4F2EA] bg-white py-6 text-center text-xs text-[#23302A]/65">
              Amigão Pet © 2026 — Projeto Modelo de Petshop com Chatbot Omnichannel • Nenhuma venda real é realizada neste ambiente.
            </footer>
            <BottomNav />
            <ChatbotWidget />
          </div>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
