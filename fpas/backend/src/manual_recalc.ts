import { PrismaClient } from '@prisma/client';
import { recalculateAppraisalTotals } from './services/scoringEngine';

const prisma = new PrismaClient();

async function runGlobalRecalc() {
    console.log('--- GLOBAL APPRAISAL RECALCULATION STARTED ---');
    
    const appraisals = await prisma.appraisal.findMany({
        where: { cycle: { status: 'OPEN' } },
        select: { id: true, faculty: { select: { fullName: true } } }
    });

    console.log(`Found ${appraisals.length} active appraisals to process.`);

    for (const app of appraisals) {
        try {
            console.log(`Processing: ${app.faculty.fullName} (${app.id})...`);
            await recalculateAppraisalTotals(app.id);
        } catch (err) {
            console.error(`Failed to recalculate ${app.id}:`, err);
        }
    }

    console.log('--- GLOBAL RECALCULATION COMPLETE ---');
}

runGlobalRecalc().finally(() => prisma.$disconnect());
