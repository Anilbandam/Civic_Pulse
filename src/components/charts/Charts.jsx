import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const COLORS = ['#2563eb', '#16a34a', '#d97706', '#9333ea', '#dc2626'];

export const GroupedBars = ({ data, xKey, series }) => (
  <ResponsiveContainer width="100%" height={280}>
    <BarChart data={data}>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis dataKey={xKey} /><YAxis allowDecimals={false} /><Tooltip /><Legend />
      {series.map((s, i) => <Bar key={s} dataKey={s} fill={COLORS[i]} />)}
    </BarChart>
  </ResponsiveContainer>
);

export const Donut = ({ data }) => (
  <ResponsiveContainer width="100%" height={280}>
    <PieChart>
      <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95}>
        {data.map((d, i) => <Cell key={d.name} fill={COLORS[i % COLORS.length]} />)}
      </Pie>
      <Tooltip /><Legend />
    </PieChart>
  </ResponsiveContainer>
);
