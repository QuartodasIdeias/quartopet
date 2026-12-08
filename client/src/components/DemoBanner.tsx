import { Info } from 'lucide-react';

export function DemoBanner() {
  return (
    <div className="bg-[#FFF2E8] border-b border-[#FAD4B4] px-3 py-1.5 text-center text-xs text-[#7B401A] flex items-center justify-center gap-1.5">
      <Info className="w-3.5 h-3.5 shrink-0 text-[#DF8248]" />
      <span>
        <strong>LOJA MODELO:</strong> Ambiente demonstrativo. Nenhum produto está sendo vendido de fato ou será entregue.
      </span>
    </div>
  );
}
