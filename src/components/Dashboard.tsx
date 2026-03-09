import React, { useState, useRef } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  AreaChart, Area, BarChart, Bar, ComposedChart
} from 'recharts';
import { 
  Activity, HeartPulse, Weight, Ruler, TrendingUp, Trophy, 
  Info, Calendar, User, ShieldCheck, ChevronRight, Upload, Loader2, Trash2, Download
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { testHistory, TestRecord } from '../data/mockData';
import { motion } from 'motion/react';
import { extractTestData } from '../services/geminiService';
import * as htmlToImage from 'html-to-image';
import jsPDF from 'jspdf';

const conceptColors: Record<string, string> = {
  "EXCELENTE": "#10b981", // emerald-500
  "MUITO BOM": "#34d399", // emerald-400
  "BOM": "#60a5fa", // blue-400
  "SATISFATÓRIO": "#facc15", // yellow-400
  "ZONA TOLERÂNCIA": "#fb923c", // orange-400
  "INSATISFATÓRIO": "#ef4444", // red-500
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-lg shadow-xl">
        <p className="text-zinc-400 text-xs mb-2 font-mono">{label}</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2 text-sm mb-1">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-zinc-300">{entry.name}:</span>
            <span className="font-medium text-zinc-50">{entry.value}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const [data, setData] = useState<TestRecord[]>(testHistory);
  const [isUploading, setIsUploading] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{title: string, type: 'error' | 'success'} | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const showToast = (title: string, type: 'error' | 'success' = 'error') => {
    setToastMessage({ title, type });
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Get latest real data (2022) or just the latest overall
  const latestData = data[data.length - 1] || data[0];
  
  // Find the most recent record that has personal info, fallback to latestData
  const latestPersonalInfo = [...data].reverse().find(d => d.name && d.saram) || latestData;

  const chartData = data.map(record => ({
    ...record,
    formattedDate: `${record.semester.includes('1') ? '1' : '2'}-${record.year}`
  }));

  const handleDeleteRecord = (id: string) => {
    setRecordToDelete(id);
  };

  const confirmDelete = () => {
    if (recordToDelete) {
      setData(prev => prev.filter(record => record.id !== recordToDelete));
      setRecordToDelete(null);
      showToast("Laudo removido com sucesso", "success");
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    let successCount = 0;
    let errorCount = 0;
    const newRecords: TestRecord[] = [];

    try {
      const promises = Array.from(files).map(async (file: File) => {
        return new Promise<void>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = async () => {
            try {
              const base64String = (reader.result as string).split(',')[1];
              const mimeType = file.type;
              
              const extractedData = await extractTestData(base64String, mimeType);
              
              const newRecord: TestRecord = {
                id: Date.now().toString() + Math.random().toString(36).substring(7),
                isMock: false,
                ...extractedData as any
              };
              newRecords.push(newRecord);
              successCount++;
            } catch (error) {
              console.error("Error processing file data:", file.name, error);
              errorCount++;
            } finally {
              resolve();
            }
          };
          reader.readAsDataURL(file);
        });
      });

      await Promise.all(promises);

      if (newRecords.length > 0) {
        setData(prev => {
          const newRecordsMap = new Map(newRecords.map(r => [`${r.year}-${r.semester}`, r]));
          const filtered = prev.filter(d => !newRecordsMap.has(`${d.year}-${d.semester}`));
          const newData = [...filtered, ...newRecords];
          return newData.sort((a, b) => {
            if (a.year !== b.year) return parseInt(a.year) - parseInt(b.year);
            return a.semester.localeCompare(b.semester);
          });
        });
      }

      if (successCount > 0 && errorCount === 0) {
        showToast(`${successCount} laudo(s) processado(s) com sucesso!`, "success");
      } else if (successCount > 0 && errorCount > 0) {
        showToast(`${successCount} processado(s), ${errorCount} erro(s).`, "error");
      } else if (errorCount > 0) {
        showToast(`Erro ao processar o(s) ${errorCount} arquivo(s).`);
      }
    } catch (error) {
      console.error("Error reading files:", error);
      showToast("Erro ao ler os arquivos.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDownloadPDF = async () => {
    const element = document.getElementById('dashboard-content');
    if (!element) return;

    setIsGeneratingPDF(true);
    try {
      // Small delay to ensure any UI states are settled
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const imgData = await htmlToImage.toPng(element, {
        quality: 1,
        backgroundColor: '#09090b', // zinc-950 background
        pixelRatio: 2, // Higher resolution
      });

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (element.offsetHeight * pdfWidth) / element.offsetWidth;

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`evolucao-tacf-${new Date().getFullYear()}.pdf`);
      
      showToast("Relatório baixado com sucesso!", "success");
    } catch (error) {
      console.error("Erro ao gerar PDF:", error);
      showToast("Erro ao gerar o relatório PDF.");
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  if (!latestData) return null;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 p-4 md:p-8 font-sans selection:bg-emerald-500/30">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 animate-in fade-in slide-in-from-top-4">
          <div className={`px-4 py-3 rounded-lg shadow-lg border ${
            toastMessage.type === 'error' 
              ? 'bg-red-500/10 border-red-500/20 text-red-400' 
              : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
          }`}>
            <p className="text-sm font-medium">{toastMessage.title}</p>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {recordToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-lg font-semibold text-zinc-100 mb-2">Remover Laudo</h3>
            <p className="text-zinc-400 text-sm mb-6">
              Tem certeza que deseja remover este laudo? Esta ação não pode ser desfeita.
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setRecordToDelete(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-zinc-300 hover:bg-zinc-800 transition-colors"
              >
                Cancelar
              </button>
              <button 
                onClick={confirmDelete}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-red-500 text-white hover:bg-red-600 transition-colors"
              >
                Remover
              </button>
            </div>
          </div>
        </div>
      )}

      <div id="dashboard-content" className="max-w-7xl mx-auto space-y-8 p-2">
        
        {/* Header Section */}
        <motion.header 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-800 pb-6"
        >
          <div>
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck className="w-6 h-6 text-emerald-500" />
              <h1 className="text-2xl font-bold tracking-tight text-zinc-100">Evolução TACF</h1>
            </div>
            <p className="text-zinc-400 text-sm max-w-xl">
              Acompanhamento histórico do Teste de Avaliação do Condicionamento Físico. 
              <span className="inline-flex items-center gap-1 ml-2 text-emerald-400/80 bg-emerald-400/10 px-2 py-0.5 rounded text-xs">
                <Info className="w-3 h-3" />
                Dados de 2022 baseados no laudo oficial. Outros anos projetados para visualização.
              </span>
            </p>
          </div>
          
          <div className="flex items-center gap-4 bg-zinc-900/50 p-3 rounded-xl border border-zinc-800/50 backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center border border-zinc-700">
                <User className="w-5 h-5 text-zinc-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-zinc-200">{latestPersonalInfo.name || "1T QOENG ELN LUCAS SAMANIEGO VICENTE"}</p>
                <div className="flex items-center gap-3 text-xs text-zinc-500 font-mono mt-0.5">
                  <span>SARAM: {latestPersonalInfo.saram || "6858465"}</span>
                  <span>IDADE: {latestPersonalInfo.age}</span>
                  <span>SEXO: {latestPersonalInfo.gender || "MASCULINO"}</span>
                </div>
              </div>
            </div>
            
            <div className="h-10 w-px bg-zinc-800 mx-2 hidden md:block"></div>
            
            <div className="hidden md:flex items-center gap-2">
              <button 
                onClick={handleDownloadPDF}
                disabled={isGeneratingPDF}
                className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-medium px-4 py-2 rounded-lg transition-colors border border-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Baixar Relatório PDF"
              >
                {isGeneratingPDF ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>{isGeneratingPDF ? 'Gerando...' : 'PDF'}</span>
              </button>

              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                accept="image/*,application/pdf" 
                multiple
                className="hidden" 
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isUploading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>{isUploading ? 'Processando...' : 'Novo Laudo'}</span>
              </button>
            </div>
          </div>
          
          {/* Mobile upload button */}
          <div className="md:hidden w-full mt-2 flex gap-2">
            <button 
              onClick={handleDownloadPDF}
              disabled={isGeneratingPDF}
              className="flex-1 flex justify-center items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-medium px-4 py-2.5 rounded-lg transition-colors border border-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGeneratingPDF ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>PDF</span>
            </button>

            <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="flex-[2] flex justify-center items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-medium px-4 py-2.5 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isUploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>{isUploading ? 'Processando...' : 'Novo Laudo'}</span>
            </button>
          </div>
        </motion.header>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}>
            <Card className="bg-gradient-to-br from-zinc-900/80 to-zinc-900/40 border-zinc-800/50">
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-zinc-400 mb-1">Conceito Global (Atual)</p>
                    <h3 className="text-2xl font-bold text-zinc-100">{latestData.concept}</h3>
                  </div>
                  <div className="p-2 bg-emerald-500/10 rounded-lg">
                    <Trophy className="w-5 h-5 text-emerald-500" />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 text-sm">
                  <span className="text-emerald-400 flex items-center">
                    <TrendingUp className="w-4 h-4 mr-1" />
                    +{((latestData.finalGrade - data[0].finalGrade) / data[0].finalGrade * 100).toFixed(1)}%
                  </span>
                  <span className="text-zinc-500">desde {data[0].year}</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }}>
            <Card className="bg-gradient-to-br from-zinc-900/80 to-zinc-900/40 border-zinc-800/50">
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-zinc-400 mb-1">VO2 Máximo</p>
                    <h3 className="text-2xl font-bold text-zinc-100">{latestData.vo2max} <span className="text-sm font-normal text-zinc-500">ml/kg/min</span></h3>
                  </div>
                  <div className="p-2 bg-blue-500/10 rounded-lg">
                    <Activity className="w-5 h-5 text-blue-500" />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 text-sm">
                  <span className="text-blue-400">
                    {latestData.runDistance}m
                  </span>
                  <span className="text-zinc-500">em 12 min</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }}>
            <Card className="bg-gradient-to-br from-zinc-900/80 to-zinc-900/40 border-zinc-800/50">
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-zinc-400 mb-1">Composição Corporal</p>
                    <h3 className="text-2xl font-bold text-zinc-100">{latestData.imc} <span className="text-sm font-normal text-zinc-500">IMC</span></h3>
                  </div>
                  <div className="p-2 bg-orange-500/10 rounded-lg">
                    <Weight className="w-5 h-5 text-orange-500" />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 text-sm">
                  <span className="text-zinc-300">{latestData.weight}kg</span>
                  <span className="text-zinc-600">•</span>
                  <span className="text-zinc-300">{latestData.waist}cm cintura</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 }}>
            <Card className="bg-gradient-to-br from-zinc-900/80 to-zinc-900/40 border-zinc-800/50">
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-zinc-400 mb-1">Força Muscular</p>
                    <h3 className="text-2xl font-bold text-zinc-100">{latestData.pushups + latestData.situps} <span className="text-sm font-normal text-zinc-500">reps totais</span></h3>
                  </div>
                  <div className="p-2 bg-indigo-500/10 rounded-lg">
                    <HeartPulse className="w-5 h-5 text-indigo-500" />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 text-sm">
                  <span className="text-zinc-300">{latestData.pushups} braço</span>
                  <span className="text-zinc-600">•</span>
                  <span className="text-zinc-300">{latestData.situps} tronco</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Neuromuscular Evolution */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
            <Card className="h-full border-zinc-800/50 bg-zinc-900/30">
              <CardHeader>
                <CardTitle className="text-lg text-zinc-200">Evolução Neuromuscular</CardTitle>
                <CardDescription>Flexão de braços e tronco ao longo do tempo</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                      <XAxis dataKey="formattedDate" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '20px' }} />
                      <Line type="monotone" dataKey="pushups" name="Flexão Braços" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                      <Line type="monotone" dataKey="situps" name="Flexão Tronco" stroke="#ec4899" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Cardiopulmonary Evolution */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
            <Card className="h-full border-zinc-800/50 bg-zinc-900/30">
              <CardHeader>
                <CardTitle className="text-lg text-zinc-200">Capacidade Cardiopulmonar</CardTitle>
                <CardDescription>Distância percorrida (12 min) e VO2 Máximo</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                      <XAxis dataKey="formattedDate" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis yAxisId="left" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis yAxisId="right" orientation="right" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '20px' }} />
                      <Bar yAxisId="left" dataKey="runDistance" name="Corrida (m)" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={40} />
                      <Line yAxisId="right" type="monotone" dataKey="vo2max" name="VO2 Máx" stroke="#10b981" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Body Composition */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
            <Card className="h-full border-zinc-800/50 bg-zinc-900/30">
              <CardHeader>
                <CardTitle className="text-lg text-zinc-200">Composição Corporal</CardTitle>
                <CardDescription>Evolução de Peso, IMC e Cintura</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                      <defs>
                        <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                      <XAxis dataKey="formattedDate" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis domain={['dataMin - 5', 'dataMax + 5']} stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '20px' }} />
                      <Area type="monotone" dataKey="weight" name="Massa (Kg)" stroke="#f59e0b" fillOpacity={1} fill="url(#colorWeight)" strokeWidth={2} />
                      <Line type="monotone" dataKey="waist" name="Cintura (cm)" stroke="#14b8a6" strokeWidth={2} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="imc" name="IMC" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Final Grade Evolution */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75 }}>
            <Card className="h-full border-zinc-800/50 bg-zinc-900/30">
              <CardHeader>
                <CardTitle className="text-lg text-zinc-200">Evolução da Nota Final</CardTitle>
                <CardDescription>Grau final obtido em cada avaliação</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[300px] w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                      <defs>
                        <linearGradient id="colorGrade" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                      <XAxis dataKey="formattedDate" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis domain={[0, 'dataMax + 2']} stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '20px' }} />
                      <Area type="monotone" dataKey="finalGrade" name="Grau Final" stroke="#10b981" fillOpacity={1} fill="url(#colorGrade)" strokeWidth={3} activeDot={{ r: 6 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Data Table */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
          <Card className="border-zinc-800/50 bg-zinc-900/30 overflow-hidden">
            <CardHeader className="border-b border-zinc-800/50">
              <CardTitle className="text-lg text-zinc-200">Histórico Detalhado</CardTitle>
              <CardDescription>Registro completo de todas as avaliações</CardDescription>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-zinc-400 uppercase bg-zinc-900/50 border-b border-zinc-800/50">
                  <tr>
                    <th className="px-6 py-4 font-medium">Ano/Semestre</th>
                    <th className="px-6 py-4 font-medium text-center">Peso/IMC</th>
                    <th className="px-6 py-4 font-medium text-center">Braços/Tronco</th>
                    <th className="px-6 py-4 font-medium text-center">Corrida (m)</th>
                    <th className="px-6 py-4 font-medium text-center">Grau Final</th>
                    <th className="px-6 py-4 font-medium text-right">Conceito</th>
                    <th className="px-6 py-4 font-medium text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50">
                  {data.slice().reverse().map((record) => (
                    <tr key={record.id} className="hover:bg-zinc-800/20 transition-colors">
                      <td className="px-6 py-4 font-medium text-zinc-200 flex items-center gap-2">
                        {record.semester}
                        {!record.isMock && (
                          <span className="bg-emerald-500/20 text-emerald-400 text-[10px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">
                            Real
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center text-zinc-300">
                        {record.weight}kg <span className="text-zinc-600 mx-1">/</span> {record.imc}
                      </td>
                      <td className="px-6 py-4 text-center text-zinc-300">
                        {record.pushups} <span className="text-zinc-600 mx-1">/</span> {record.situps}
                      </td>
                      <td className="px-6 py-4 text-center text-zinc-300 font-mono">
                        {record.runDistance}
                      </td>
                      <td className="px-6 py-4 text-center text-zinc-300 font-mono">
                        {record.finalGrade.toFixed(1)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span 
                          className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border"
                          style={{ 
                            backgroundColor: `${conceptColors[record.concept] || '#71717a'}15`,
                            color: conceptColors[record.concept] || '#a1a1aa',
                            borderColor: `${conceptColors[record.concept] || '#71717a'}30`
                          }}
                        >
                          {record.concept}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => handleDeleteRecord(record.id)}
                          className="text-zinc-500 hover:text-red-400 transition-colors p-1.5 rounded-md hover:bg-red-400/10 inline-flex items-center justify-center"
                          title="Remover laudo"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </motion.div>

      </div>
    </div>
  );
}
