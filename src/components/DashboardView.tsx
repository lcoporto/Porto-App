import { motion, AnimatePresence } from "motion/react";
import { Camera, Upload, Package, CheckCircle2, AlertCircle, ShoppingCart, Truck, Star, Info, Search } from "lucide-react";
import { useState, useRef } from "react";
import { APP_STRINGS, RANKING_WEIGHTS } from "../constants";
import { identificarPecaPelaImagem, buscarMelhoresOfertasNaWeb } from "../services/geminiService";
import { verificarEstoqueInterno } from "../services/firebaseService";

export default function DashboardView() {
  const [step, setStep] = useState<'capture' | 'identifying' | 'results'>('capture');
  const [image, setImage] = useState<string | null>(null);
  const [partData, setPartData] = useState<any>(null);
  const [stockInfo, setStockInfo] = useState<any>(null);
  const [offers, setOffers] = useState<any[]>([]);
  const [loadingOffers, setLoadingOffers] = useState(false);
  const [vehicleData, setVehicleData] = useState({ placa: 'ABC-1234', vin: '9BWZZZ...843' });
  const [showVehicleEditor, setShowVehicleEditor] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = (event.target?.result as string).split(',')[1];
      setImage(event.target?.result as string);
      setStep('identifying');
      
      const result = await identificarPecaPelaImagem(base64);
      if (result) {
        setPartData(result);
        const internalStock = await verificarEstoqueInterno(result.categoria, result.codigosOEM || []);
        setStockInfo(internalStock);
        
        setStep('results');
        
        // Se não tem no estoque, busca ofertas
        if (!internalStock) {
          setLoadingOffers(true);
          const webOffers = await buscarMelhoresOfertasNaWeb(result.nomePeca, result.codigosOEM || []);
          
          // Aplicar ranking
          const rankedOffers = webOffers.map((off: any) => {
            const normalizedPrice = off.preco / 1000; // Simplificado
            const normalizedDelivery = off.prazoEntregaDays / 10;
            const normalizedReputation = 1 - (off.reputacao / 5);
            
            const score = (normalizedPrice * RANKING_WEIGHTS.price) + 
                          (normalizedDelivery * RANKING_WEIGHTS.delivery) + 
                          (normalizedReputation * RANKING_WEIGHTS.reputation);
            
            return { ...off, score };
          }).sort((a: any, b: any) => a.score - b.score);

          setOffers(rankedOffers);
          setLoadingOffers(false);
        }
      } else {
        setStep('capture');
        alert("Não foi possível identificar a peça. Tente uma foto mais clara.");
      }
    };
    reader.readAsDataURL(file);
  };

  const reset = () => {
    setStep('capture');
    setImage(null);
    setPartData(null);
    setStockInfo(null);
    setOffers([]);
  };

  return (
    <div className="min-h-screen bg-[#F5F5F0] pb-20">
      {/* Header */}
      <header className="bg-white border-b border-[#E5E5E0] px-6 py-4 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-[#141414] rounded-lg flex items-center justify-center text-white font-bold">S</div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#141414]">{APP_STRINGS.nome}</h1>
              <p className="text-[10px] uppercase tracking-widest text-gray-500 font-medium">{APP_STRINGS.slogan}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowVehicleEditor(!showVehicleEditor)}
              className="px-4 py-2 border border-gray-200 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-gray-50 transition-colors flex items-center gap-2"
            >
              <Package size={14} />
              {vehicleData.placa}
            </button>
            <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
              <Info size={20} className="text-gray-400" />
            </button>
          </div>
        </div>
      </header>

      {/* Vehicle Editor */}
      <AnimatePresence>
        {showVehicleEditor && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-[#141414] text-white overflow-hidden"
          >
            <div className="max-w-5xl mx-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-widest text-gray-400 font-bold">{APP_STRINGS.placa}</label>
                <input 
                  type="text" 
                  value={vehicleData.placa} 
                  onChange={(e) => setVehicleData({...vehicleData, placa: e.target.value})}
                  className="w-full bg-white/10 rounded-lg p-2 font-mono text-lg outline-none focus:ring-1 ring-white/30"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-widest text-gray-400 font-bold">VIN (Número do Chassi)</label>
                <input 
                  type="text" 
                  value={vehicleData.vin} 
                  onChange={(e) => setVehicleData({...vehicleData, vin: e.target.value})}
                  className="w-full bg-white/10 rounded-lg p-2 font-mono text-lg outline-none focus:ring-1 ring-white/30"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="max-w-5xl mx-auto p-6">
        <AnimatePresence mode="wait">
          {step === 'capture' && (
            <motion.div 
              key="capture"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col items-center justify-center min-h-[60vh] gap-8"
            >
              <div className="text-center space-y-2">
                <h2 className="text-3xl font-serif italic text-[#141414]">{APP_STRINGS.identificarPeca}</h2>
                <p className="text-gray-500">Capture ou envie uma imagem nítida da peça para começar.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl">
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-4 bg-white p-12 rounded-3xl border-2 border-dashed border-gray-200 hover:border-[#141414] hover:bg-gray-50 transition-all group"
                >
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center group-hover:bg-[#141414] group-hover:text-white transition-all">
                    <Camera size={32} />
                  </div>
                  <span className="font-medium">{APP_STRINGS.capturarFoto}</span>
                </button>

                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-4 bg-white p-12 rounded-3xl border-2 border-dashed border-gray-200 hover:border-[#141414] hover:bg-gray-50 transition-all group"
                >
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center group-hover:bg-[#141414] group-hover:text-white transition-all">
                    <Upload size={32} />
                  </div>
                  <span className="font-medium">{APP_STRINGS.carregarFoto}</span>
                </button>
              </div>
              
              <input 
                type="file" 
                accept="image/*" 
                capture="environment" 
                onChange={handleCapture}
                className="hidden" 
                ref={fileInputRef}
              />
            </motion.div>
          )}

          {step === 'identifying' && (
            <motion.div 
              key="identifying"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center min-h-[60vh] gap-6"
            >
              <div className="relative">
                <div className="w-32 h-32 border-4 border-gray-200 border-t-[#141414] rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Search className="text-[#141414]" size={32} />
                </div>
              </div>
              <p className="text-xl font-medium animate-pulse">{APP_STRINGS.processando}</p>
            </motion.div>
          )}

          {step === 'results' && partData && (
            <motion.div 
              key="results"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-8"
            >
              {/* Part Info Card */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1 space-y-4">
                  <div className="aspect-square bg-white rounded-3xl overflow-hidden shadow-sm border border-gray-100 relative">
                    <img src={image!} alt="Captura" className="w-full h-full object-cover" />
                    <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur-sm p-3 rounded-2xl flex items-center justify-between border border-white/20">
                      <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Confiança</span>
                      <span className="text-sm font-mono font-bold text-[#141414]">{(partData.confianca * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                  
                  <button 
                    onClick={reset}
                    className="w-full py-4 rounded-2xl bg-white border border-gray-200 font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                  >
                    <Camera size={18} />
                    {APP_STRINGS.buscarNovamente}
                  </button>
                </div>

                <div className="lg:col-span-2 space-y-6">
                  <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6">
                    <div className="flex justify-between items-start">
                      <div>
                        <h2 className="text-sm uppercase tracking-widest text-gray-400 font-bold mb-1">{partData.categoria}</h2>
                        <h3 className="text-3xl font-serif text-[#141414]">{partData.nomePeca}</h3>
                      </div>
                      <div className="flex gap-2">
                        {partData.codigosOEM?.map((code: string) => (
                          <span key={code} className="px-3 py-1 bg-gray-100 rounded-lg text-xs font-mono font-bold text-gray-600 border border-gray-200">
                            {code}
                          </span>
                        ))}
                      </div>
                    </div>
                    
                    <p className="text-gray-600 leading-relaxed text-lg italic">
                      "{partData.descricao}"
                    </p>

                    <div className="pt-6 border-t border-gray-100">
                      {stockInfo ? (
                        <div className="bg-green-50 border border-green-100 p-6 rounded-2xl flex items-center gap-4 text-green-700">
                          <CheckCircle2 size={32} />
                          <div>
                            <p className="font-bold text-lg">{APP_STRINGS.emEstoque}</p>
                            <p className="text-sm opacity-80">{stockInfo.quantidade} unidades disponíveis em {stockInfo.localizacao}</p>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-amber-50 border border-amber-100 p-6 rounded-2xl flex items-center gap-4 text-amber-700">
                          <AlertCircle size={32} />
                          <div>
                            <p className="font-bold text-lg">{APP_STRINGS.foraEstoque}</p>
                            <p className="text-sm opacity-80">Iniciando busca em representantes e marketplaces internacionais...</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Offer List */}
              {!stockInfo && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="space-y-6"
                >
                  <div className="flex justify-between items-end">
                    <div>
                      <h3 className="text-2xl font-serif italic text-[#141414]">{APP_STRINGS.melhoresOfertas}</h3>
                      <p className="text-gray-500 text-sm">{APP_STRINGS.rankingExplicacao}</p>
                    </div>
                  </div>

                  {loadingOffers ? (
                    <div className="flex flex-col items-center py-20 gap-4">
                      <div className="w-10 h-10 border-2 border-gray-200 border-t-[#141414] rounded-full animate-spin"></div>
                      <p className="text-sm text-gray-500">Sincronizando cotações em tempo real...</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {offers.map((offer, index) => (
                        <motion.div 
                          key={index}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: index * 0.1 }}
                          className={`bg-white p-6 rounded-3xl shadow-sm border ${index === 0 ? 'border-[#141414] ring-1 ring-[#141414]' : 'border-gray-100'} flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden`}
                        >
                          {index === 0 && (
                            <div className="absolute top-0 right-0 bg-[#141414] text-white text-[10px] font-bold px-3 py-1 rounded-bl-xl uppercase tracking-tighter">
                              Melhor Escolha
                            </div>
                          )}
                          
                          <div className="space-y-4">
                            <div className="flex justify-between items-start">
                              <h4 className="font-bold text-lg text-[#141414]">{offer.nomeFornecedor}</h4>
                              <div className="flex items-center gap-1 bg-yellow-400/10 text-yellow-700 px-2 py-0.5 rounded-lg text-xs font-bold">
                                <Star size={12} fill="currentColor" />
                                {offer.reputacao.toFixed(1)}
                              </div>
                            </div>

                            <div className="space-y-2">
                              <div className="flex justify-between text-sm text-gray-500">
                                <span>{APP_STRINGS.preco}</span>
                                <span className="font-mono text-[#141414] font-bold">R$ {offer.preco.toFixed(2)}</span>
                              </div>
                              <div className="flex justify-between text-sm text-gray-500">
                                <span>Frete</span>
                                <span className="font-mono text-[#141414] font-bold">R$ {offer.custoEnvio.toFixed(2)}</span>
                              </div>
                              <div className="flex justify-between text-sm text-gray-500 pt-2 border-t border-gray-50">
                                <span className="font-bold text-[#141414]">{APP_STRINGS.total}</span>
                                <span className="text-xl font-mono text-[#141414] font-bold">R$ {(offer.preco + offer.custoEnvio).toFixed(2)}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 text-sm text-[#141414] bg-gray-100 p-3 rounded-2xl">
                              <Truck size={16} />
                              <span>{APP_STRINGS.tempoEntrega}: <strong>{offer.prazoEntregaDays} dias</strong></span>
                            </div>
                          </div>

                          <button className="w-full mt-6 py-4 bg-[#141414] text-white rounded-2xl font-bold hover:bg-gray-800 transition-colors flex items-center justify-center gap-2">
                            <ShoppingCart size={18} />
                            {APP_STRINGS.comprar}
                          </button>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Nav for Mobile */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#E5E5E0] px-8 py-4 flex justify-around md:hidden">
        <button aria-label="Início" className="p-2 text-[#141414]"><Package size={24} /></button>
        <button aria-label="Histórico" className="p-2 text-gray-400"><Star size={24} /></button>
        <button aria-label="Perfil" className="p-2 text-gray-400"><Info size={24} /></button>
      </nav>
    </div>
  );
}
