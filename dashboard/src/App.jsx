import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend } from 'recharts';

const API_URL = 'http://localhost:3000/api/analytics';
const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

export default function App() {
  const [data, setData] = useState({ distribution: [], daily_meals: [], funnel: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(API_URL)
      .then(res => res.json())
      .then(json => {
        setData(json);
        setLoading(false);
      })
      .catch(err => {
        console.error("Dashboard fetch error:", err);
        setLoading(false);
      });
  }, []);

  if (loading) return <div>Loading Analytics...</div>;

  // Format Data for Recharts
  const pieData = data.distribution.map(d => ({ name: d.ab_group || "Unknown", value: d.count }));
  const barData = data.daily_meals.map(d => ({ name: d.date, Meals: d.count }));
  const funnelData = data.funnel.map(d => ({ name: d.event_name, count: d.count }));

  return (
    <div style={{ padding: 40, maxWidth: 1000, margin: '0 auto' }}>
      <h1 style={{ marginBottom: 40, borderBottom: '2px solid #ddd', paddingBottom: 10 }}>CalorAI Analytics Dashboard</h1>
      
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 40 }}>
        
        {/* A/B Group Distribution */}
        <div style={{ backgroundColor: '#fff', padding: 20, borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <h3>A/B Experiment Distribution</h3>
          <PieChart width={300} height={300}>
            <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} fill="#8884d8" dataKey="value" label>
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </div>

        {/* Daily Meals Logging (Last 7 Days) */}
        <div style={{ backgroundColor: '#fff', padding: 20, borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <h3>Daily Meal Logging (Past 7 Days)</h3>
          <BarChart width={500} height={300} data={barData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="Meals" fill="#82ca9d" />
          </BarChart>
        </div>

        {/* Onboarding Funnel Completion */}
        <div style={{ backgroundColor: '#fff', padding: 20, borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.1)', width: '100%' }}>
          <h3>Onboarding Funnel (Test Group)</h3>
          {funnelData.length === 0 ? (
            <p>No funnel data available yet.</p>
          ) : (
            <div style={{ display: 'flex', gap: 20 }}>
              {funnelData.map(step => (
                <div key={step.name} style={{ textAlign: 'center', backgroundColor: '#e6f7ff', padding: 20, borderRadius: 8, flex: 1 }}>
                  <h4>{step.name}</h4>
                  <h2>{step.count} users</h2>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
