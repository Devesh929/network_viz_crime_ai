import React from 'react';
import ReactECharts from 'echarts-for-react';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker } from 'react-leaflet';
import { ShieldAlert, TrendingUp, AlertTriangle, Users } from 'lucide-react';

export default function StateDashboard() {
  
  // MOCK DATA for Hackathon demo
  const timeSeriesData = {
    xAxis: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    series: [
      { name: 'Cyber Fraud', data: [120, 132, 101, 134, 190, 230], type: 'line', smooth: true, itemStyle: { color: '#3b82f6' } },
      { name: 'Chain Snatching', data: [220, 182, 191, 234, 290, 330], type: 'line', smooth: true, itemStyle: { color: '#ef4444' } },
      { name: 'Property Theft', data: [150, 232, 201, 154, 190, 330], type: 'line', smooth: true, itemStyle: { color: '#10b981' } }
    ]
  };

  const socioDemoData = {
    tooltip: { trigger: 'item' },
    series: [
      {
        name: 'Age Group',
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: false,
        itemStyle: { borderRadius: 10, borderColor: '#0f172a', borderWidth: 2 },
        label: { show: false },
        data: [
          { value: 1048, name: '18-25', itemStyle: { color: '#3b82f6' } },
          { value: 735, name: '26-35', itemStyle: { color: '#8b5cf6' } },
          { value: 580, name: '36-45', itemStyle: { color: '#10b981' } },
          { value: 484, name: '45+', itemStyle: { color: '#f59e0b' } }
        ]
      }
    ]
  };

  const hotspots = [
    { id: 1, lat: 12.9716, lng: 77.5946, severity: 8, name: 'MG Road (High Snatching)' },
    { id: 2, lat: 12.9250, lng: 77.5938, severity: 5, name: 'Jayanagar (Property)' },
    { id: 3, lat: 13.0068, lng: 77.5811, severity: 9, name: 'Malleswaram (Cyber Ring)' }
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">State Intelligence Overview</h1>
          <p className="text-slate-400 mt-1">Real-time sociological patterns and predictive risk scoring.</p>
        </div>
        <div className="flex gap-2">
          <button className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded text-sm hover:bg-slate-700 transition">Last 30 Days</button>
          <button className="px-3 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-500 transition shadow-lg shadow-blue-900/20">Generate Report</button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Active Alerts', value: '24', icon: AlertTriangle, color: 'text-amber-500', bg: 'bg-amber-500/10' },
          { label: 'Emerging Clusters', value: '3', icon: TrendingUp, color: 'text-rose-500', bg: 'bg-rose-500/10' },
          { label: 'Arrests (YTD)', value: '1,492', icon: ShieldAlert, color: 'text-blue-500', bg: 'bg-blue-500/10' },
          { label: 'Repeat Offenders', value: '18%', icon: Users, color: 'text-purple-500', bg: 'bg-purple-500/10' }
        ].map((kpi, i) => (
          <div key={i} className="glass-panel p-5 flex items-center gap-4">
            <div className={`p-3 rounded-xl ${kpi.bg}`}>
              <kpi.icon className={kpi.color} size={24} />
            </div>
            <div>
              <p className="text-slate-400 text-sm font-medium">{kpi.label}</p>
              <p className="text-2xl font-bold text-white">{kpi.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Map */}
        <div className="glass-panel lg:col-span-2 p-1 flex flex-col h-[400px]">
          <div className="p-4 pb-2 border-b border-slate-800/50 flex justify-between items-center">
            <h2 className="text-lg font-semibold text-white">Spatiotemporal Clusters</h2>
            <span className="text-xs bg-rose-500/20 text-rose-400 px-2 py-1 rounded-full border border-rose-500/30">Live Anomaly</span>
          </div>
          <div className="flex-1 rounded-b-xl overflow-hidden relative">
            <MapContainer center={[12.9716, 77.5946]} zoom={12} style={{ height: '100%', width: '100%' }}>
                <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" attribution="" />
                {hotspots.map(h => (
                  <CircleMarker 
                    key={h.id} 
                    center={[h.lat, h.lng]} 
                    radius={h.severity * 3} 
                    pathOptions={{ color: h.severity > 7 ? '#ef4444' : '#f59e0b', fillColor: h.severity > 7 ? '#ef4444' : '#f59e0b', fillOpacity: 0.4 }}
                  >
                    <Popup className="dark-popup">{h.name}</Popup>
                  </CircleMarker>
                ))}
            </MapContainer>
          </div>
        </div>

        {/* Socio Demographics */}
        <div className="glass-panel p-4 h-[400px] flex flex-col">
          <h2 className="text-lg font-semibold text-white mb-4">Criminological Age Profiling</h2>
          <div className="flex-1 w-full">
            <ReactECharts option={socioDemoData} style={{ height: '100%', width: '100%' }} />
          </div>
        </div>

        {/* Trends */}
        <div className="glass-panel lg:col-span-3 p-4 h-[350px] flex flex-col">
          <h2 className="text-lg font-semibold text-white mb-4">Modus Operandi Trends</h2>
          <div className="flex-1 w-full">
            <ReactECharts 
              option={{
                tooltip: { trigger: 'axis', backgroundColor: 'rgba(15, 23, 42, 0.9)', textStyle: { color: '#fff' } },
                legend: { data: timeSeriesData.series.map(s => s.name), textStyle: { color: '#94a3b8' } },
                xAxis: { type: 'category', data: timeSeriesData.xAxis, axisLine: { lineStyle: { color: '#475569' } } },
                yAxis: { type: 'value', splitLine: { lineStyle: { color: '#1e293b' } } },
                series: timeSeriesData.series.map(s => ({ ...s, areaStyle: { opacity: 0.1 } }))
              }} 
              style={{ height: '100%', width: '100%' }} 
            />
          </div>
        </div>
      </div>

    </div>
  );
}
