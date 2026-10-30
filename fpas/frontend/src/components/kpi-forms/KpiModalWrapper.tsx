import React from 'react';
import { BaseGridProps } from './types';
import WorkloadGrid from './WorkloadGrid';
import InnovativeTeachingGrid from './InnovativeTeachingGrid';
import RemedialTeachingGrid from './RemedialTeachingGrid';
import ExaminationDutiesGrid from './ExaminationDutiesGrid';
import StudentPassGrid from './StudentPassGrid';
import StudentFeedbackGrid from './StudentFeedbackGrid';
import CourseRevisionGrid from './CourseRevisionGrid';
import StakeholderFeedbackGrid from './StakeholderFeedbackGrid';
import CourseFileGrid from './CourseFileGrid';
import MentorMenteeGrid from './MentorMenteeGrid';
import ResearchPapersGrid from './ResearchPapersGrid';
import BooksAndConferencesGrid from './BooksAndConferencesGrid';
import FundedProjectsGrid from './FundedProjectsGrid';
import ConsultancyGrid from './ConsultancyGrid';
import StudentResearchGrid from './StudentResearchGrid';
import ProfessionalDevGrid from './ProfessionalDevGrid';
import InvitedTalksGrid from './InvitedTalksGrid';
import ConferencesOrganisedGrid from './ConferencesOrganisedGrid';
import EContentGrid from './EContentGrid';
import PatentsGrid from './PatentsGrid';
import MoUsGrid from './MoUsGrid';
import CoCurricularActivitiesGrid from './CoCurricularActivitiesGrid';
import ExtensionActivitiesGrid from './ExtensionActivitiesGrid';
import SportsCulturalGrid from './SportsCulturalGrid';
import IndustryInteractionGrid from './IndustryInteractionGrid';
import AdminResponsibilitiesGrid from './AdminResponsibilitiesGrid';
import UniversityContributionGrid from './UniversityContributionGrid';
import InstituteContributionGrid from './InstituteContributionGrid';
import TrustContributionGrid from './TrustContributionGrid';
import SocietyContributionGrid from './SocietyContributionGrid';
import ProfessionalQualitiesGrid from './ProfessionalQualitiesGrid';

/**
 * Map of KPI codes to their grid components
 */
const KPI_COMPONENTS: Record<string, React.ComponentType<BaseGridProps<any>>> = {
  '1.1': WorkloadGrid,
  '1.2': InnovativeTeachingGrid,
  '1.3': RemedialTeachingGrid,
  '1.4': ExaminationDutiesGrid,
  '1.5': StudentPassGrid,
  '1.6': StudentFeedbackGrid,
  '1.7': CourseRevisionGrid,
  '1.8': StakeholderFeedbackGrid,
  '1.9': CourseFileGrid,
  '1.10': MentorMenteeGrid,
  '2.1': ResearchPapersGrid,
  '2.2': BooksAndConferencesGrid,
  '2.3': FundedProjectsGrid,
  '2.4': ConsultancyGrid,
  '2.5': StudentResearchGrid,
  '2.6': ProfessionalDevGrid,
  '2.7': InvitedTalksGrid,
  '2.8': ConferencesOrganisedGrid,
  '2.9': EContentGrid,
  '2.10': PatentsGrid,
  '2.11': MoUsGrid,
  '3.1': CoCurricularActivitiesGrid,
  '3.2': ExtensionActivitiesGrid,
  '3.3': SportsCulturalGrid,
  '3.4': IndustryInteractionGrid,
  '3.5': AdminResponsibilitiesGrid,
  '4.1': UniversityContributionGrid,
  '4.2': InstituteContributionGrid,
  '4.3': TrustContributionGrid,
  '4.4': SocietyContributionGrid,
  '5.1': ProfessionalQualitiesGrid,
};

interface KpiModalWrapperProps {
  kpiCode: string;
  initialData?: any;
  onDataChange: (data: any) => void;
  onAutoSave?: (data: any) => Promise<void>;
  onClose: () => void;
  onNext?: () => void;
  onPrevious?: () => void;
  onEvidence?: () => void;
  evidenceCount?: number;
  isReadOnly?: boolean;
}

/**
 * Dynamic wrapper component that renders the appropriate KPI grid
 * Replaces 500+ lines of conditional rendering in Dashboard.tsx
 */
export const KpiModalWrapper: React.FC<KpiModalWrapperProps> = ({
  kpiCode,
  initialData,
  onDataChange,
  onAutoSave,
  onClose,
  onNext,
  onPrevious,
  onEvidence,
  evidenceCount = 0,
  isReadOnly,
}) => {
  const GridComponent = KPI_COMPONENTS[kpiCode];

  if (!GridComponent) {
    return (
      <div className="bg-academic-paper border border-academic-border shadow-2xl rounded-sm p-8 text-center">
        <h2 className="font-serif text-xl font-bold text-academic-dark mb-2">
          KPI {kpiCode} Not Implemented
        </h2>
        <p className="text-academic-slate text-sm">
          This KPI form is not yet available or is handled differently.
        </p>
        <button
          onClick={onClose}
          className="mt-4 px-6 py-2 bg-academic-dark text-white text-xs font-bold uppercase tracking-widest rounded-sm hover:bg-academic-slate transition-all"
        >
          Close
        </button>
      </div>
    );
  }

  return (
    
    <div className="animate-in slide-in-from-bottom-8 duration-500">
      <GridComponent
        kpiCode={kpiCode}
        initialData={initialData}
        onDataChange={onDataChange}
        onAutoSave={onAutoSave}
        onClose={onClose}
        onNext={onNext}
        onPrevious={onPrevious}
        onEvidence={onEvidence}
        evidenceCount={evidenceCount}
        isReadOnly={isReadOnly}
      />
    </div>
  );
};
