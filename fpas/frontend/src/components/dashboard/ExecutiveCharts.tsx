import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Bar, Pie, Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const ACADEMIC_COLORS = {
  dark: '#0F172A',
  gold: '#D97706',
  paper: '#F8FAFC',
  border: '#E2E8F0',
  slate: '#64748B',
  emerald: '#10B981',
  crimson: '#BE123C'
};

export function DepartmentBarChart({ data }: { data: any[] }) {
  const chartData = {
    labels: data.map(d => d.name),
    datasets: [
      {
        label: 'Avg Performance Score',
        data: data.map(d => d.avgScore),
        backgroundColor: ACADEMIC_COLORS.dark,
        hoverBackgroundColor: ACADEMIC_COLORS.gold,
        borderRadius: 2,
        barThickness: 40,
      }
    ]
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: ACADEMIC_COLORS.dark,
        titleFont: { family: 'Playfair Display', size: 14 },
        bodyFont: { family: 'Outfit', size: 12 },
        padding: 12,
        cornerRadius: 2,
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: ACADEMIC_COLORS.border, drawTicks: false },
        ticks: { font: { family: 'Outfit', size: 10 }, color: ACADEMIC_COLORS.slate }
      },
      x: {
        grid: { display: false },
        ticks: { font: { family: 'Outfit', size: 10, weight: 'bold' as const }, color: ACADEMIC_COLORS.dark }
      }
    }
  };

  return <Bar data={chartData} options={options} />;
}

export function StatusPieChart({ data }: { data: any[] }) {
  const chartData = {
    labels: data.map(d => d.status),
    datasets: [
      {
        data: data.map(d => d.count),
        backgroundColor: [
          ACADEMIC_COLORS.dark,
          ACADEMIC_COLORS.gold,
          ACADEMIC_COLORS.slate,
          ACADEMIC_COLORS.emerald,
          ACADEMIC_COLORS.crimson,
          '#6366F1'
        ],
        borderWidth: 0,
        hoverOffset: 10
      }
    ]
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
        labels: {
          font: { family: 'Outfit', size: 10, weight: 'bold' as const },
          color: ACADEMIC_COLORS.dark,
          usePointStyle: true,
          padding: 20
        }
      },
      tooltip: {
        backgroundColor: ACADEMIC_COLORS.dark,
        padding: 12,
        cornerRadius: 2,
      }
    }
  };

  return <Pie data={chartData} options={options} />;
}

export function ScoreTrendLine({ data }: { data: any[] }) {
  const chartData = {
    labels: data.map(d => d.year),
    datasets: [
      {
        label: 'University Avg Score',
        data: data.map(d => d.score),
        borderColor: ACADEMIC_COLORS.gold,
        backgroundColor: 'rgba(217, 119, 6, 0.05)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: ACADEMIC_COLORS.gold,
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6
      }
    ]
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: ACADEMIC_COLORS.dark,
        padding: 12,
        cornerRadius: 2,
      }
    },
    scales: {
      y: {
        grid: { color: ACADEMIC_COLORS.border },
        ticks: { font: { family: 'Outfit', size: 10 }, color: ACADEMIC_COLORS.slate }
      },
      x: {
        grid: { display: false },
        ticks: { font: { family: 'Outfit', size: 10, weight: 'bold' as const }, color: ACADEMIC_COLORS.dark }
      }
    }
  };

  return <Line data={chartData} options={options} />;
}
