import PDFDocument from 'pdfkit';

export interface DossierStatSnapshot {
  seasonLabel: string;
  competitionName: string;
  appearances: number | null;
  starts: number | null;
  minutesPlayed: number | null;
  goals: number | null;
  assists: number | null;
  expectedGoals: number | null;
  expectedAssists: number | null;
  progressivePasses: number | null;
  tacklesWon: number | null;
  scoutIqRating: number | null;
  per90Metrics: Record<string, number> | null;
  sampleSizeSufficient: boolean;
}

export interface DossierReportItem {
  matchContext: string | null;
  matchDate: Date | null;
  minutesObserved: number | null;
  technicalRating: number | null;
  tacticalRating: number | null;
  physicalRating: number | null;
  mentalRating: number | null;
  overallRating: number;
  strengths: string | null;
  weaknesses: string | null;
  summary: string | null;
  recommendation: string;
  isApproved: boolean;
  createdAt: Date;
  authorName: string;
}

export interface PlayerDossierPdfInput {
  workspaceName: string;
  exportedAt: Date;
  player: {
    id: string;
    fullName: string;
    age: number | null;
    nationality: string;
    clubName: string | null;
    primaryPosition: string;
    secondaryPositions: string[];
    preferredFoot: string | null;
    marketValueEur: number | null;
    dataSource: string;
    isSynthetic: boolean;
  };
  latestStat: DossierStatSnapshot | null;
  reports: DossierReportItem[];
}

function fmtNum(val: number | null | undefined, decimals = 0): string {
  if (val === null || val === undefined) return 'N/A';
  return decimals > 0 ? val.toFixed(decimals) : String(val);
}

function fmtCurrency(val: number | null): string {
  if (val === null || val === undefined) return 'N/A';
  return `EUR ${val.toLocaleString('en-US')}`;
}

export function buildPlayerDossierPdf(
  input: PlayerDossierPdfInput,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 42,
      info: {
        Title: `ScoutIQ Dossier — ${input.player.fullName}`,
        Author: `ScoutIQ (${input.workspaceName})`,
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err: Error) => reject(err));

    const pageWidth = doc.page.width;
    const leftMargin = doc.page.margins.left;
    const contentWidth = pageWidth - leftMargin * 2;
    const exportDate = input.exportedAt.toISOString().slice(0, 10);

    // -----------------------------------------------------------------------
    // 1. Header Bar
    // -----------------------------------------------------------------------
    doc.rect(0, 0, pageWidth, 74).fill('#090D16');
    doc
      .fillColor('#10B981')
      .font('Helvetica-Bold')
      .fontSize(11)
      .text('SCOUTIQ — CONFIDENTIAL RECRUITMENT DOSSIER', leftMargin, 20, {
        width: contentWidth,
      });
    doc
      .fillColor('#F1F5F9')
      .font('Helvetica')
      .fontSize(9.5)
      .text(
        `Club Workspace: ${input.workspaceName}   |   Exported: ${exportDate}   |   Player ID: ${input.player.id}`,
        leftMargin,
        40,
        { width: contentWidth },
      );

    doc.y = 92;

    // -----------------------------------------------------------------------
    // 2. Player Identity & Bio
    // -----------------------------------------------------------------------
    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(18)
      .text(input.player.fullName, leftMargin, doc.y);

    const positions = [
      input.player.primaryPosition,
      ...input.player.secondaryPositions,
    ].join(' / ');

    doc.moveDown(0.35);
    doc
      .fillColor('#334155')
      .font('Helvetica')
      .fontSize(10)
      .text(
        `${positions}  ·  ${input.player.clubName ?? 'Club Unlisted'}  ·  ${input.player.nationality}`,
      );

    if (input.player.isSynthetic) {
      doc.moveDown(0.5);
      const bannerY = doc.y;
      doc
        .rect(leftMargin, bannerY, contentWidth, 22)
        .fillAndStroke('#FEF3C7', '#F59E0B');
      doc
        .fillColor('#92400E')
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text(
          `SYNTHETIC DEMO DATA (${input.player.dataSource}) — Sample telemetry for platform evaluation only.`,
          leftMargin + 8,
          bannerY + 6,
          { width: contentWidth - 16 },
        );
      doc.y = bannerY + 30;
    } else {
      doc.moveDown(0.4);
      doc
        .fillColor('#64748B')
        .font('Helvetica')
        .fontSize(8.5)
        .text(`Data Source: ${input.player.dataSource}`);
      doc.moveDown(0.4);
    }

    // Bio grid
    const bioTop = doc.y;
    const colW = contentWidth / 3;
    const bioCells: Array<[string, string]> = [
      ['Age', input.player.age !== null ? `${input.player.age} yrs` : 'N/A'],
      ['Nationality', input.player.nationality],
      ['Club', input.player.clubName ?? 'N/A'],
      ['Primary Position', input.player.primaryPosition],
      ['Preferred Foot', input.player.preferredFoot ?? 'N/A'],
      ['Market Value', fmtCurrency(input.player.marketValueEur)],
    ];

    doc
      .rect(leftMargin, bioTop, contentWidth, 72)
      .fillAndStroke('#F8FAFC', '#CBD5E1');

    bioCells.forEach(([label, value], idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const cellX = leftMargin + col * colW + 10;
      const cellY = bioTop + row * 34 + 8;
      doc
        .fillColor('#64748B')
        .font('Helvetica-Bold')
        .fontSize(7.5)
        .text(label.toUpperCase(), cellX, cellY, { width: colW - 16 });
      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text(value, cellX, cellY + 10, { width: colW - 16 });
    });

    doc.y = bioTop + 86;

    // -----------------------------------------------------------------------
    // 3. Season Performance & Per-90 Metrics Table
    // -----------------------------------------------------------------------
    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text('SEASON PERFORMANCE & PER-90 METRICS', leftMargin, doc.y);

    doc.moveDown(0.3);
    if (!input.latestStat) {
      doc
        .fillColor('#64748B')
        .font('Helvetica')
        .fontSize(9.5)
        .text('No verified season statistical records available.');
      doc.moveDown(0.8);
    } else {
      const st = input.latestStat;
      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(9)
        .text(
          `${st.seasonLabel} · ${st.competitionName} · Sample Confidence: ${
            st.sampleSizeSufficient ? 'Sufficient (900+ min)' : 'Low Sample (<900 min)'
          }`,
        );
      doc.moveDown(0.45);

      const per90 = st.per90Metrics ?? {};
      const metricRows: Array<[string, string, string]> = [
        ['Minutes Played', fmtNum(st.minutesPlayed), '—'],
        ['Goals', fmtNum(st.goals), fmtNum(per90.goalsPer90, 2)],
        ['Assists', fmtNum(st.assists), fmtNum(per90.assistsPer90, 2)],
        ['Expected Goals (xG)', fmtNum(st.expectedGoals, 2), fmtNum(per90.xgPer90, 2)],
        ['Expected Assists (xA)', fmtNum(st.expectedAssists, 2), fmtNum(per90.xaPer90, 2)],
        [
          'Progressive Passes',
          fmtNum(st.progressivePasses),
          fmtNum(per90.progressivePassesPer90, 2),
        ],
        [
          'Tackles Won',
          fmtNum(st.tacklesWon),
          fmtNum(per90.tacklesWonPer90, 2),
        ],
        ['ScoutIQ Rating', fmtNum(st.scoutIqRating, 1), 'Composite (0-100)'],
      ];

      const tableTop = doc.y;
      const rowH = 20;
      const colMetricW = contentWidth * 0.52;
      const colRawW = contentWidth * 0.24;
      const colPer90W = contentWidth * 0.24;

      // Table Header
      doc.rect(leftMargin, tableTop, contentWidth, rowH).fill('#0F1623');
      doc
        .fillColor('#F1F5F9')
        .font('Helvetica-Bold')
        .fontSize(8)
        .text('METRIC', leftMargin + 8, tableTop + 6, { width: colMetricW - 12 })
        .text('SEASON TOTAL', leftMargin + colMetricW, tableTop + 6, {
          width: colRawW - 8,
          align: 'right',
        })
        .text('PER 90 MIN', leftMargin + colMetricW + colRawW, tableTop + 6, {
          width: colPer90W - 8,
          align: 'right',
        });

      metricRows.forEach(([metricName, rawVal, per90Val], idx) => {
        const y = tableTop + rowH * (idx + 1);
        doc
          .rect(leftMargin, y, contentWidth, rowH)
          .fillAndStroke(idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC', '#E2E8F0');
        doc
          .fillColor('#0F172A')
          .font('Helvetica')
          .fontSize(8.5)
          .text(metricName, leftMargin + 8, y + 6, { width: colMetricW - 12 })
          .font('Helvetica-Bold')
          .text(rawVal, leftMargin + colMetricW, y + 6, {
            width: colRawW - 8,
            align: 'right',
          })
          .fillColor('#059669')
          .text(per90Val, leftMargin + colMetricW + colRawW, y + 6, {
            width: colPer90W - 8,
            align: 'right',
          });
      });

      doc.y = tableTop + rowH * (metricRows.length + 1) + 16;
    }

    // -----------------------------------------------------------------------
    // 4. Workspace-Private Scouting Reports
    // -----------------------------------------------------------------------
    if (doc.y > doc.page.height - 150) {
      doc.addPage();
    }

    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(
        `CLUB WORKSPACE SCOUTING REPORTS (${input.reports.length})`,
        leftMargin,
        doc.y,
      );
    doc.moveDown(0.4);

    if (input.reports.length === 0) {
      doc
        .fillColor('#64748B')
        .font('Helvetica')
        .fontSize(9.5)
        .text(
          'No private scouting reports have been logged for this player in your club workspace.',
        );
    } else {
      for (const report of input.reports) {
        if (doc.y > doc.page.height - 130) {
          doc.addPage();
        }

        const reportTitle = report.matchContext ?? 'Match / Video Evaluation';
        const reportDate = (report.matchDate ?? report.createdAt)
          .toISOString()
          .slice(0, 10);

        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(10)
          .text(`${reportTitle}  (${reportDate})`, leftMargin, doc.y);

        doc
          .fillColor('#475569')
          .font('Helvetica')
          .fontSize(8.5)
          .text(
            `Scout: ${report.authorName}  |  Verdict: ${report.recommendation}${
              report.isApproved ? ' (Approved)' : ' (Pending Sign-off)'
            }  |  Overall: ${report.overallRating.toFixed(1)}/10`,
          );

        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .text(
            `Technical: ${fmtNum(report.technicalRating, 1)}   Tactical: ${fmtNum(
              report.tacticalRating,
              1,
            )}   Physical: ${fmtNum(report.physicalRating, 1)}   Mental: ${fmtNum(
              report.mentalRating,
              1,
            )}`,
          );

        if (report.summary) {
          doc.moveDown(0.2);
          doc
            .fillColor('#1E293B')
            .font('Helvetica')
            .fontSize(8.5)
            .text(`Summary: ${report.summary}`, { width: contentWidth });
        }

        if (report.strengths) {
          doc
            .fillColor('#334155')
            .font('Helvetica')
            .fontSize(8.5)
            .text(`Strengths: ${report.strengths}`, { width: contentWidth });
        }

        if (report.weaknesses) {
          doc
            .fillColor('#334155')
            .font('Helvetica')
            .fontSize(8.5)
            .text(`Weaknesses: ${report.weaknesses}`, { width: contentWidth });
        }

        doc.moveDown(0.6);
        doc
          .moveTo(leftMargin, doc.y)
          .lineTo(leftMargin + contentWidth, doc.y)
          .strokeColor('#E2E8F0')
          .stroke();
        doc.moveDown(0.6);
      }
    }

    doc.end();
  });
}
