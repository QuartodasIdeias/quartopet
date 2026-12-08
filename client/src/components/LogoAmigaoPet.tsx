interface LogoProps {
  className?: string;
  showText?: boolean;
}

export function LogoAmigaoPet({ className = 'h-10 w-10', showText = true }: LogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* Silhueta exclusiva: Pessoa abraçando um cão de um lado, um gato do outro e um passarinho na cabeça */}
      <svg
        viewBox="0 0 84 84"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label="Logo Amigão Pet"
      >
        {/* Fundo orgânico pastel */}
        <circle cx="42" cy="42" r="40" fill="#E4F2EA" stroke="#C5E3D2" strokeWidth="2" />

        {/* Passarinho pousado na cabeça */}
        <path
          d="M36 16C36 12.5 39 10 42.5 10C45.2 10 47.4 11.7 48 14L51 13.5L49 16.5C48.2 18.8 46 20 43.2 20H37.5L35 18.2L36 16Z"
          fill="#F29F67"
        />
        <circle cx="45.2" cy="13.5" r="0.9" fill="#23302A" />

        {/* Cabeça e tronco da pessoa ao centro (abraçando os dois) */}
        <circle cx="42" cy="27" r="7" fill="#4E9A75" />
        <path
          d="M27 52C27 42 33 36 42 36C51 36 57 42 57 52V66C57 68.2 55.2 70 53 70H31C28.8 70 27 68.2 27 66V52Z"
          fill="#4E9A75"
        />

        {/* Braços envolvendo cão e gato */}
        <path
          d="M29 43C23 45 19 49 18 54C17.5 56.5 19.5 58 21.8 57.2C25 56 28 53 31 50"
          stroke="#3E8261"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M55 43C61 45 65 49 66 54C66.5 56.5 64.5 58 62.2 57.2C59 56 56 53 53 50"
          stroke="#3E8261"
          strokeWidth="4.2"
          strokeLinecap="round"
        />

        {/* Silhueta do Cão (lado esquerdo) */}
        <path
          d="M15 49C15 44.5 18 41.5 21.5 41.5C23 41.5 24.4 42.2 25.3 43.3L27.2 40.5C28.2 42 28.5 44.2 27.8 46.2C28.7 48 29 50.2 29 53V67C29 68.7 27.6 70 26 70H18C16.3 70 15 68.7 15 67V49Z"
          fill="#F29F67"
        />
        {/* Orelha caída do cão */}
        <path d="M16.5 44C14.5 46 14 49.5 15.2 52" stroke="#DF8248" strokeWidth="2.6" strokeLinecap="round" />

        {/* Silhueta do Gato (lado direito) */}
        <path
          d="M55 52C55 48.2 56.2 45.5 57.6 43.8L57 39.5L60.8 42.2C61.6 42 62.5 42 63.3 42.2L67 39.5L66.4 43.8C67.8 45.5 69 48.2 69 52V67C69 68.7 67.7 70 66 70H58C56.3 70 55 68.7 55 67V52Z"
          fill="#FAD4B4"
          stroke="#DF8248"
          strokeWidth="1.4"
        />
        {/* Rabo do gato */}
        <path d="M68 65C72 64 74 60 72.5 56.5" stroke="#DF8248" strokeWidth="2.6" strokeLinecap="round" />
      </svg>

      {showText && (
        <div className="leading-tight">
          <span className="block font-[var(--font-display)] text-lg font-extrabold tracking-tight text-[#23302A]">
            Amigão <span className="text-[#4E9A75]">Pet</span>
          </span>
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#DF8248]">
            Cuidado &amp; Loja Modelo
          </span>
        </div>
      )}
    </div>
  );
}
