import { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, CheckCircle, Clock, User, Calendar, FileDown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

type DashboardData = {
  totalEmployees: number;
  totalDeliveries: number;
  qualityPercentage: number;
  onTimePercentage: number;
  employeeStats: Array<{
    id: string;
    name: string;
    position: string;
    availableHours: number;
    workedHours: number;
    monthlyCost: number;
    earnedValue: number;
    qualityDeliveries: number;
    totalDeliveries: number;
    onTimeDeliveries: number;
  }>;
};

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<string>('all');
  const [periodType, setPeriodType] = useState<'annual' | 'monthly'>('annual');
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [loading, setLoading] = useState(true);
  const [availableYears, setAvailableYears] = useState<number[]>([]);

  useEffect(() => {
    loadAvailableYears();
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [periodType, selectedYear, selectedMonth]);

  const loadAvailableYears = async () => {
    const { data } = await supabase
      .from('employee_monthly_hours')
      .select('year')
      .order('year', { ascending: false });

    if (data) {
      const years = [...new Set(data.map(d => d.year))];
      setAvailableYears(years.length > 0 ? years : [new Date().getFullYear()]);
    }
  };

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const { data: employees } = await supabase
        .from('employees')
        .select('*')
        .eq('is_active', true)
        .order('full_name');

      let deliveriesQuery = supabase
        .from('deliveries')
        .select(`
          *,
          service_stages (
            average_cost,
            estimated_hours,
            service_types (
              description,
              average_ticket
            )
          )
        `);

      if (periodType === 'monthly') {
        const startDate = new Date(selectedYear, selectedMonth - 1, 1).toISOString().split('T')[0];
        const endDate = new Date(selectedYear, selectedMonth, 0).toISOString().split('T')[0];
        deliveriesQuery = deliveriesQuery.gte('delivery_date', startDate).lte('delivery_date', endDate);
      } else {
        const startDate = `${selectedYear}-01-01`;
        const endDate = `${selectedYear}-12-31`;
        deliveriesQuery = deliveriesQuery.gte('delivery_date', startDate).lte('delivery_date', endDate);
      }

      const { data: deliveries } = await deliveriesQuery;

      let hoursQuery = supabase
        .from('employee_monthly_hours')
        .select('*')
        .eq('year', selectedYear);

      if (periodType === 'monthly') {
        hoursQuery = hoursQuery.eq('month', selectedMonth);
      }

      const { data: monthlyHours } = await hoursQuery;

      if (!employees || !deliveries) return;

      const employeeStats = employees.map((emp) => {
        const empDeliveries = deliveries.filter((d) => d.employee_id === emp.id);
        const empHours = monthlyHours?.filter((h) => h.employee_id === emp.id) || [];

        const availableHours = empHours.reduce((sum, h) => sum + parseFloat(String(h.total_hours)), 0);
        const workedHours = empDeliveries.reduce((sum, d) => sum + parseFloat(String(d.hours_spent)), 0);
        const earnedValue = empDeliveries.reduce((sum, d) => {
          const stage = d.service_stages as any;
          const serviceType = stage?.service_types as any;
          const hoursSpent = parseFloat(String(d.hours_spent));

          if (serviceType?.description === 'Outras atividades') {
            const averageTicket = parseFloat(String(serviceType.average_ticket || 0));
            return sum + (hoursSpent * averageTicket);
          }

          return sum + (stage?.average_cost || 0);
        }, 0);

        const qualityDeliveries = empDeliveries.filter((d) => d.quality_delivered).length;
        const onTimeDeliveries = empDeliveries.filter((d) => d.delivered_on_time).length;

        return {
          id: emp.id,
          name: emp.full_name,
          position: emp.position,
          availableHours,
          workedHours,
          monthlyCost: parseFloat(String(emp.monthly_cost)),
          earnedValue,
          qualityDeliveries,
          totalDeliveries: empDeliveries.length,
          onTimeDeliveries,
        };
      });

      const totalDeliveries = deliveries.length;
      const qualityDeliveries = deliveries.filter((d) => d.quality_delivered).length;
      const onTimeDeliveries = deliveries.filter((d) => d.delivered_on_time).length;

      setData({
        totalEmployees: employees.length,
        totalDeliveries,
        qualityPercentage: totalDeliveries > 0 ? (qualityDeliveries / totalDeliveries) * 100 : 0,
        onTimePercentage: totalDeliveries > 0 ? (onTimeDeliveries / totalDeliveries) * 100 : 0,
        employeeStats,
      });
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportReport = async () => {
    if (!data) return;

    try {
      let deliveriesQuery = supabase
        .from('deliveries')
        .select(`
          *,
          employees (full_name, position),
          service_stages (
            name,
            service_types (description)
          )
        `);

      if (selectedEmployee !== 'all') {
        deliveriesQuery = deliveriesQuery.eq('employee_id', selectedEmployee);
      }

      if (periodType === 'monthly') {
        const startDate = new Date(selectedYear, selectedMonth - 1, 1).toISOString().split('T')[0];
        const endDate = new Date(selectedYear, selectedMonth, 0).toISOString().split('T')[0];
        deliveriesQuery = deliveriesQuery.gte('delivery_date', startDate).lte('delivery_date', endDate);
      } else {
        const startDate = `${selectedYear}-01-01`;
        const endDate = `${selectedYear}-12-31`;
        deliveriesQuery = deliveriesQuery.gte('delivery_date', startDate).lte('delivery_date', endDate);
      }

      deliveriesQuery = deliveriesQuery.order('delivery_date', { ascending: false });

      const { data: deliveries } = await deliveriesQuery;

      const doc = new jsPDF();

      const periodText = periodType === 'monthly'
        ? `${MONTHS[selectedMonth - 1]} de ${selectedYear}`
        : `Ano ${selectedYear}`;

      const employeeText = selectedEmployee === 'all'
        ? 'Todos os Colaboradores'
        : data.employeeStats.find(e => e.id === selectedEmployee)?.name || 'Todos os Colaboradores';

      doc.setFontSize(18);
      doc.text('Relatório de Desempenho', 105, 15, { align: 'center' });

      doc.setFontSize(12);
      doc.text(`Período: ${periodText}`, 105, 25, { align: 'center' });
      doc.text(`Colaborador: ${employeeText}`, 105, 32, { align: 'center' });

      let yPosition = 45;

      doc.setFontSize(14);
      doc.text('Indicadores Gerais', 14, yPosition);
      yPosition += 10;

      const indicators = [
        ['Total de Colaboradores', data.totalEmployees.toString()],
        ['Total de Entregas', data.totalDeliveries.toString()],
        ['% Qualidade', `${data.qualityPercentage.toFixed(1)}%`],
        ['% Entregas no Prazo', `${data.onTimePercentage.toFixed(1)}%`]
      ];

      autoTable(doc, {
        startY: yPosition,
        head: [['Indicador', 'Valor']],
        body: indicators,
        theme: 'grid',
        headStyles: { fillColor: [59, 130, 246] },
      });

      yPosition = (doc as any).lastAutoTable.finalY + 15;

      doc.setFontSize(14);
      doc.text('Desempenho por Colaborador', 14, yPosition);
      yPosition += 7;

      const filteredStats = selectedEmployee === 'all'
        ? data.employeeStats
        : data.employeeStats.filter(e => e.id === selectedEmployee);

      const employeeRows = filteredStats.map(emp => [
        emp.name,
        emp.position,
        `${emp.availableHours.toFixed(1)}h`,
        `${emp.workedHours.toFixed(1)}h`,
        `R$ ${emp.monthlyCost.toFixed(2)}`,
        `R$ ${emp.earnedValue.toFixed(2)}`,
        `${emp.totalDeliveries}`,
        `${emp.qualityDeliveries}`,
        `${emp.onTimeDeliveries}`
      ]);

      autoTable(doc, {
        startY: yPosition,
        head: [['Nome', 'Setor', 'H. Disp.', 'H. Trab.', 'Custo', 'Valor Ganho', 'Entregas', 'Qualidade', 'No Prazo']],
        body: employeeRows,
        theme: 'grid',
        headStyles: { fillColor: [59, 130, 246] },
        styles: { fontSize: 8 },
        columnStyles: {
          0: { cellWidth: 30 },
          1: { cellWidth: 25 },
          2: { cellWidth: 15 },
          3: { cellWidth: 15 },
          4: { cellWidth: 20 },
          5: { cellWidth: 25 },
          6: { cellWidth: 15 },
          7: { cellWidth: 15 },
          8: { cellWidth: 15 }
        }
      });

      if (deliveries && deliveries.length > 0) {
        doc.addPage();

        doc.setFontSize(14);
        doc.text('Detalhamento das Entregas', 14, 15);

        const deliveryRows = deliveries.map(d => {
          const empData = d.employees as any;
          const stageData = d.service_stages as any;
          const serviceTypeData = stageData?.service_types as any;

          return [
            new Date(d.delivery_date + 'T00:00:00').toLocaleDateString('pt-BR'),
            d.budget_number || '-',
            d.client || '-',
            empData?.full_name || '-',
            serviceTypeData?.description || '-',
            stageData?.name || '-',
            `${d.hours_spent}h`,
            d.quality_delivered ? 'Sim' : 'Não',
            d.delivered_on_time ? 'Sim' : 'Não'
          ];
        });

        autoTable(doc, {
          startY: 22,
          head: [['Data', 'Orçamento', 'Cliente', 'Colaborador', 'Tipo Serviço', 'Etapa', 'Horas', 'Qualidade', 'No Prazo']],
          body: deliveryRows,
          theme: 'grid',
          headStyles: { fillColor: [34, 197, 94] },
          styles: { fontSize: 7 },
          columnStyles: {
            0: { cellWidth: 20 },
            1: { cellWidth: 20 },
            2: { cellWidth: 25 },
            3: { cellWidth: 25 },
            4: { cellWidth: 30 },
            5: { cellWidth: 25 },
            6: { cellWidth: 15 },
            7: { cellWidth: 15 },
            8: { cellWidth: 15 }
          }
        });
      }

      const fileName = `relatorio_${periodType === 'monthly' ? MONTHS[selectedMonth - 1] : selectedYear}_${employeeText.replace(/\s+/g, '_')}.pdf`;
      doc.save(fileName);

    } catch (error) {
      console.error('Error exporting report:', error);
      alert('Erro ao exportar relatório');
    }
  };

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-md">
        <p className="text-center text-gray-600">Carregando dados...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-md">
        <p className="text-center text-gray-600">Nenhum dado disponível</p>
      </div>
    );
  }

  const filteredStats = selectedEmployee === 'all'
    ? data.employeeStats
    : data.employeeStats.filter((s) => s.id === selectedEmployee);

  const totalAvailableHours = filteredStats.reduce((sum, s) => sum + s.availableHours, 0);
  const totalWorkedHours = filteredStats.reduce((sum, s) => sum + s.workedHours, 0);
  const totalCost = filteredStats.reduce((sum, s) => sum + s.monthlyCost, 0);
  const totalEarned = filteredStats.reduce((sum, s) => sum + s.earnedValue, 0);
  const totalQualityDeliveries = filteredStats.reduce((sum, s) => sum + s.qualityDeliveries, 0);
  const totalAllDeliveries = filteredStats.reduce((sum, s) => sum + s.totalDeliveries, 0);
  const totalOnTimeDeliveries = filteredStats.reduce((sum, s) => sum + s.onTimeDeliveries, 0);

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <BarChart3 size={24} className="text-gray-700" />
          <h2 className="text-2xl font-bold text-gray-800">Dashboard de Indicadores</h2>
        </div>
        <button
          onClick={exportReport}
          className="flex items-center gap-2 bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors font-medium"
        >
          <FileDown size={20} />
          Exportar Relatório
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 bg-gray-50 p-4 rounded-lg border border-gray-200">
        <div>
          <label className="block text-gray-700 font-medium mb-2 text-sm">Colaborador</label>
          <select
            value={selectedEmployee}
            onChange={(e) => setSelectedEmployee(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">Visão Geral</option>
            {data.employeeStats.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-gray-700 font-medium mb-2 text-sm">Período</label>
          <select
            value={periodType}
            onChange={(e) => setPeriodType(e.target.value as 'annual' | 'monthly')}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="annual">Anual</option>
            <option value="monthly">Mensal</option>
          </select>
        </div>

        <div>
          <label className="block text-gray-700 font-medium mb-2 text-sm">Ano</label>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {availableYears.length > 0 ? (
              availableYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))
            ) : (
              <option value={new Date().getFullYear()}>{new Date().getFullYear()}</option>
            )}
          </select>
        </div>

        {periodType === 'monthly' && (
          <div>
            <label className="block text-gray-700 font-medium mb-2 text-sm">Mês</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {MONTHS.map((month, index) => (
                <option key={index} value={index + 1}>
                  {month}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
          <div className="flex items-center gap-2 mb-2">
            <User size={20} className="text-blue-600" />
            <span className="text-blue-600 font-medium">Colaboradores</span>
          </div>
          <p className="text-3xl font-bold text-blue-800">{filteredStats.length}</p>
        </div>

        <div className="bg-green-50 p-4 rounded-lg border border-green-200">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={20} className="text-green-600" />
            <span className="text-green-600 font-medium">Total de Entregas</span>
          </div>
          <p className="text-3xl font-bold text-green-800">{totalAllDeliveries}</p>
        </div>

        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle size={20} className="text-purple-600" />
            <span className="text-purple-600 font-medium">Com Qualidade</span>
          </div>
          <p className="text-3xl font-bold text-purple-800">
            {totalAllDeliveries > 0 ? ((totalQualityDeliveries / totalAllDeliveries) * 100).toFixed(1) : 0}%
          </p>
        </div>

        <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
          <div className="flex items-center gap-2 mb-2">
            <Clock size={20} className="text-orange-600" />
            <span className="text-orange-600 font-medium">No Prazo</span>
          </div>
          <p className="text-3xl font-bold text-orange-800">
            {totalAllDeliveries > 0 ? ((totalOnTimeDeliveries / totalAllDeliveries) * 100).toFixed(1) : 0}%
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Horas Disponíveis vs Trabalhadas</h3>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-gray-600">Horas Disponíveis</span>
                <span className="font-semibold text-gray-800">{totalAvailableHours.toFixed(1)}h</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-4">
                <div
                  className="bg-blue-500 h-4 rounded-full transition-all"
                  style={{ width: '100%' }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-gray-600">Horas Trabalhadas</span>
                <span className="font-semibold text-gray-800">{totalWorkedHours.toFixed(1)}h</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-4">
                <div
                  className="bg-green-500 h-4 rounded-full transition-all"
                  style={{
                    width: totalAvailableHours > 0
                      ? `${Math.min((totalWorkedHours / totalAvailableHours) * 100, 100)}%`
                      : '0%'
                  }}
                />
              </div>
            </div>
            <div className="pt-2 border-t border-gray-300">
              <div className="flex justify-between">
                <span className="text-gray-600">Taxa de Utilização</span>
                <span className="font-bold text-blue-600">
                  {totalAvailableHours > 0
                    ? ((totalWorkedHours / totalAvailableHours) * 100).toFixed(1)
                    : 0}%
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Custo vs Valor Obtido</h3>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-gray-600">Custo Total</span>
                <span className="font-semibold text-red-600">R$ {totalCost.toFixed(2)}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-4">
                <div
                  className="bg-red-500 h-4 rounded-full transition-all"
                  style={{ width: '100%' }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-gray-600">Valor Obtido</span>
                <span className="font-semibold text-green-600">R$ {totalEarned.toFixed(2)}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-4">
                <div
                  className="bg-green-500 h-4 rounded-full transition-all"
                  style={{
                    width: totalCost > 0
                      ? `${Math.min((totalEarned / totalCost) * 100, 100)}%`
                      : '0%'
                  }}
                />
              </div>
            </div>
            <div className="pt-2 border-t border-gray-300">
              <div className="flex justify-between">
                <span className="text-gray-600">ROI</span>
                <span className={`font-bold ${totalEarned >= totalCost ? 'text-green-600' : 'text-red-600'}`}>
                  {totalCost > 0
                    ? `${(((totalEarned - totalCost) / totalCost) * 100).toFixed(1)}%`
                    : '0%'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Entregas por Qualidade</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-green-600 font-medium">Com Qualidade</span>
                <span className="font-bold text-green-700">{totalQualityDeliveries}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-6">
                <div
                  className="bg-green-500 h-6 rounded-full flex items-center justify-center text-white text-sm font-semibold transition-all"
                  style={{
                    width: totalAllDeliveries > 0
                      ? `${(totalQualityDeliveries / totalAllDeliveries) * 100}%`
                      : '0%'
                  }}
                >
                  {totalAllDeliveries > 0 ? `${((totalQualityDeliveries / totalAllDeliveries) * 100).toFixed(0)}%` : '0%'}
                </div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-red-600 font-medium">Sem Qualidade</span>
                <span className="font-bold text-red-700">{totalAllDeliveries - totalQualityDeliveries}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-6">
                <div
                  className="bg-red-500 h-6 rounded-full flex items-center justify-center text-white text-sm font-semibold transition-all"
                  style={{
                    width: totalAllDeliveries > 0
                      ? `${((totalAllDeliveries - totalQualityDeliveries) / totalAllDeliveries) * 100}%`
                      : '0%'
                  }}
                >
                  {totalAllDeliveries > 0 ? `${(((totalAllDeliveries - totalQualityDeliveries) / totalAllDeliveries) * 100).toFixed(0)}%` : '0%'}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Entregas por Prazo</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-green-600 font-medium">No Prazo</span>
                <span className="font-bold text-green-700">{totalOnTimeDeliveries}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-6">
                <div
                  className="bg-green-500 h-6 rounded-full flex items-center justify-center text-white text-sm font-semibold transition-all"
                  style={{
                    width: totalAllDeliveries > 0
                      ? `${(totalOnTimeDeliveries / totalAllDeliveries) * 100}%`
                      : '0%'
                  }}
                >
                  {totalAllDeliveries > 0 ? `${((totalOnTimeDeliveries / totalAllDeliveries) * 100).toFixed(0)}%` : '0%'}
                </div>
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-red-600 font-medium">Fora do Prazo</span>
                <span className="font-bold text-red-700">{totalAllDeliveries - totalOnTimeDeliveries}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-6">
                <div
                  className="bg-red-500 h-6 rounded-full flex items-center justify-center text-white text-sm font-semibold transition-all"
                  style={{
                    width: totalAllDeliveries > 0
                      ? `${((totalAllDeliveries - totalOnTimeDeliveries) / totalAllDeliveries) * 100}%`
                      : '0%'
                  }}
                >
                  {totalAllDeliveries > 0 ? `${(((totalAllDeliveries - totalOnTimeDeliveries) / totalAllDeliveries) * 100).toFixed(0)}%` : '0%'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {selectedEmployee !== 'all' && (
        <div className="mt-8 bg-blue-50 p-6 rounded-lg border border-blue-200">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Detalhes do Colaborador</h3>
          {filteredStats.map((stat) => (
            <div key={stat.id} className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-gray-600 text-sm">Nome</p>
                <p className="font-semibold text-gray-800">{stat.name}</p>
              </div>
              <div>
                <p className="text-gray-600 text-sm">Setor</p>
                <p className="font-semibold text-gray-800">{stat.position}</p>
              </div>
              <div>
                <p className="text-gray-600 text-sm">Entregas Totais</p>
                <p className="font-semibold text-gray-800">{stat.totalDeliveries}</p>
              </div>
              <div>
                <p className="text-gray-600 text-sm">Custo Mensal</p>
                <p className="font-semibold text-gray-800">R$ {stat.monthlyCost.toFixed(2)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
