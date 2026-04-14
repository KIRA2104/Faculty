import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { Radar } from 'react-chartjs-2';

ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

interface PerformanceCompassProps {
  scores: number[]; // [S1, S2, S3, S4, S5]
  maxScores: number[];
  labels?: string[];
}

export const PerformanceCompass = ({ 
  scores, 
  maxScores,
  labels = ['Teaching (S1)', 'Research (S2)', 'Co-Curricular (S3)', 'Contributions (S4)', 'Admin Review (S5)']
}: PerformanceCompassProps) => {
  const activeLabels = labels.slice(0, scores.length);
  // Normalize scores to percentage for fairer visual representation in radar
  const normalizedData = scores.map((s, i) => (s / (maxScores[i] || 1)) * 100);

  const data = {
    labels: activeLabels,
    datasets: [
      {
        label: 'Current Performance',
        data: normalizedData,
        backgroundColor: 'rgba(26, 43, 75, 0.2)',
        borderColor: '#1A2B4B',
        borderWidth: 2,
        pointBackgroundColor: '#C5A059',
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: '#1A2B4B',
      },
    ],
  };

  const options = {
    scales: {
      r: {
        angleLines: {
          display: true,
          color: 'rgba(226, 232, 240, 0.5)',
        },
        grid: {
          color: 'rgba(226, 232, 240, 0.5)',
        },
        suggestedMin: 0,
        suggestedMax: 100,
        ticks: {
          display: false,
          stepSize: 20
        },
        pointLabels: {
          font: {
            family: "'Outfit'",
            size: 10,
            weight: 'bold' as const
          },
          color: '#4A5568'
        }
      },
    },
    plugins: {
      legend: {
        display: false,
      },
    },
    maintainAspectRatio: false,
  };

  return (
    <div className="bg-white border border-academic-border p-6 rounded-sm academic-grid h-full flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <h3 className="font-serif text-lg font-bold text-academic-dark">Performance Compass</h3>
        <span className="text-[10px] font-bold text-academic-gold uppercase tracking-widest">Sectional Balance</span>
      </div>
      <div className="flex-1 relative min-h-[300px]">
        <Radar data={data} options={options} />
      </div>
      <div className="mt-4 pt-4 border-t border-academic-border text-center">
        <p className="text-[10px] text-academic-slate leading-tight italic">
          Visualization represents normalized scores across sections. 
          Values above 80 indicate mastery.
        </p>
      </div>
    </div>
  );
};
