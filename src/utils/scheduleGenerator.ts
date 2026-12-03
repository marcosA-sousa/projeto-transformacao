import { formatMinutesAsHHMM } from '../data/transitData';
import {
  BusLineMetric,
  CompanyRules,
  GanttBlock,
  GanttTrack,
  GeneratedScheduleResult,
  ScaleModel,
} from '../types/transit';

const DRIVER_POOL = [
  'Carlos Mendes',
  'Renata Souza',
  'João Pereira',
  'Marcos Vieira',
  'Fernanda Costa',
  'Eduardo Lima',
  'Patrícia Rocha',
  'Roberto Alves',
  'André Santana',
  'Luciana Prado',
];

const ADJACENT_LINES = ['L.102', 'L.401', 'L.315', 'L.510'];

export interface ScheduleBuilderParams {
  line: BusLineMetric;
  lineName: string;
  avgTripMinutes: number;
  availableFleet: number;
  garageDistanceKm: number;
  scaleModel: ScaleModel;
  minInterjornadaHours: number;
  intrajornadaMin: number;
  intrajornadaMode: '1h' | 'frac';
  enableCasamentos: boolean;
  rules: CompanyRules;
  preloadedCar?: string | null;
}

const TIMELINE_START_MIN = 300; // 05:00
const TIMELINE_END_MIN = 1140; // 19:00
const TIMELINE_SPAN = TIMELINE_END_MIN - TIMELINE_START_MIN; // 840 min (14h)

export function generateSchedule(
  params: ScheduleBuilderParams
): GeneratedScheduleResult {
  const {
    line,
    avgTripMinutes,
    availableFleet,
    garageDistanceKm,
    scaleModel,
    minInterjornadaHours,
    intrajornadaMin,
    intrajornadaMode,
    enableCasamentos,
    rules,
    preloadedCar,
  } = params;

  const trackCount = Math.min(Math.max(4, Math.min(availableFleet, 6)), 6);
  const workMinutesTarget =
    scaleModel === '5x2-6h'
      ? 360
      : scaleModel === '4x3-10h'
      ? 540
      : 440; // ~7h20 productive inside 8h window

  const effectiveBreakMin =
    scaleModel === '5x2-6h'
      ? Math.min(30, intrajornadaMin)
      : Math.max(60, intrajornadaMin);

  const firstBlockMin = Math.round(workMinutesTarget * 0.52);
  const secondBlockMin = workMinutesTarget - firstBlockMin;

  const baseCarPrefix = Number(line.code.slice(0, 1)) * 1000 + 114;

  const tracks: GanttTrack[] = [];
  let totalProductiveKm = 0;
  let totalDeadheadKmDaily = 0;
  let totalCasamentos = 0;

  for (let i = 0; i < trackCount; i++) {
    const startOffsetMin = 20 + i * Math.max(35, Math.round(avgTripMinutes * 0.9));
    const shiftStart = TIMELINE_START_MIN + startOffsetMin;
    const trip1End = shiftStart + firstBlockMin;
    const breakEnd = trip1End + effectiveBreakMin;

    const blocks: GanttBlock[] = [];

    // Initial offset gap
    if (startOffsetMin > 0) {
      blocks.push({
        id: `gap-${i}`,
        type: 'gap',
        label: '',
        startMin: TIMELINE_START_MIN,
        endMin: shiftStart,
        widthPct: Number(((startOffsetMin / TIMELINE_SPAN) * 100).toFixed(2)),
        detail: '',
      });
    }

    const canPlacePreCasamento = enableCasamentos && i === 3;
    const canPlaceMidCasamento = enableCasamentos && i % 3 === 0;
    const canPlaceEndCasamento = enableCasamentos && i % 3 === 1;
    const casamentoDuration = Math.min(95, Math.max(65, avgTripMinutes + 30));
    const adjLine = ADJACENT_LINES[i % ADJACENT_LINES.length];

    let trackCasamentos = 0;

    if (canPlacePreCasamento) {
      const preStart = Math.max(TIMELINE_START_MIN + 40, shiftStart - casamentoDuration);
      blocks[0].widthPct = Number(
        (((preStart - TIMELINE_START_MIN) / TIMELINE_SPAN) * 100).toFixed(2)
      );
      blocks.push({
        id: `cas-pre-${i}`,
        type: 'casamento',
        label: `Casam. ${adjLine}`,
        startMin: preStart,
        endMin: shiftStart,
        widthPct: Number(((casamentoDuration / TIMELINE_SPAN) * 100).toFixed(2)),
        detail: `Aproveitamento de saída da garagem acoplado à ${adjLine} (${formatMinutesAsHHMM(
          preStart
        )}–${formatMinutesAsHHMM(shiftStart)}) — reduz ${garageDistanceKm.toFixed(
          1
        )} km mortos`,
        lineCode: adjLine,
      });
      trackCasamentos += 1;
    }

    // Block 1: Viagem Normal Manhã
    blocks.push({
      id: `trip1-${i}`,
      type: 'trip',
      label: `${formatMinutesAsHHMM(shiftStart)}–${formatMinutesAsHHMM(trip1End)}`,
      startMin: shiftStart,
      endMin: trip1End,
      widthPct: Number(((firstBlockMin / TIMELINE_SPAN) * 100).toFixed(2)),
      detail: `Viagem normal (${Math.max(
        2,
        Math.round(firstBlockMin / Math.max(20, avgTripMinutes))
      )} ciclos de ${avgTripMinutes} min na Linha ${line.code})`,
      lineCode: `L.${line.code}`,
    });

    // Block 2: Intervalo Intrajornada
    const breakLabel =
      scaleModel === '5x2-6h'
        ? `${effectiveBreakMin}m`
        : intrajornadaMode === 'frac'
        ? '30m+30m'
        : `${Math.floor(effectiveBreakMin / 60)}h${String(
            effectiveBreakMin % 60
          ).padStart(2, '0')}`;

    blocks.push({
      id: `brk-${i}`,
      type: 'break',
      label: breakLabel,
      startMin: trip1End,
      endMin: breakEnd,
      widthPct: Number(((effectiveBreakMin / TIMELINE_SPAN) * 100).toFixed(2)),
      detail: `Intervalo intrajornada CLT (${formatMinutesAsHHMM(
        trip1End
      )}–${formatMinutesAsHHMM(breakEnd)})`,
    });

    let secondTripStart = breakEnd;
    if (canPlaceMidCasamento) {
      const casEnd = secondTripStart + casamentoDuration;
      blocks.push({
        id: `cas-mid-${i}`,
        type: 'casamento',
        label: `Casam. ${adjLine}`,
        startMin: secondTripStart,
        endMin: casEnd,
        widthPct: Number(((casamentoDuration / TIMELINE_SPAN) * 100).toFixed(2)),
        detail: `Viagem suplementar ${adjLine} (${formatMinutesAsHHMM(
          secondTripStart
        )}–${formatMinutesAsHHMM(casEnd)}) — aproveita janela ociosa no terminal`,
        lineCode: adjLine,
      });
      secondTripStart = casEnd + 10;
      trackCasamentos += 1;
    }

    const trip2End = Math.min(TIMELINE_END_MIN - 15, secondTripStart + secondBlockMin);
    const actualTrip2Min = Math.max(90, trip2End - secondTripStart);

    blocks.push({
      id: `trip2-${i}`,
      type: 'trip',
      label: `${formatMinutesAsHHMM(secondTripStart)}–${formatMinutesAsHHMM(
        secondTripStart + actualTrip2Min
      )}`,
      startMin: secondTripStart,
      endMin: secondTripStart + actualTrip2Min,
      widthPct: Number(((actualTrip2Min / TIMELINE_SPAN) * 100).toFixed(2)),
      detail: `Viagem normal período complementar (${Math.max(
        2,
        Math.round(actualTrip2Min / Math.max(20, avgTripMinutes))
      )} ciclos completos)`,
      lineCode: `L.${line.code}`,
    });

    if (canPlaceEndCasamento) {
      const endCasStart = secondTripStart + actualTrip2Min;
      const endCasDur = Math.min(casamentoDuration, TIMELINE_END_MIN - endCasStart);
      if (endCasDur >= 45) {
        blocks.push({
          id: `cas-end-${i}`,
          type: 'casamento',
          label: `Casam. ${adjLine}`,
          startMin: endCasStart,
          endMin: endCasStart + endCasDur,
          widthPct: Number(((endCasDur / TIMELINE_SPAN) * 100).toFixed(2)),
          detail: `Retorno produtivo acoplado à ${adjLine} (${formatMinutesAsHHMM(
            endCasStart
          )}–${formatMinutesAsHHMM(endCasStart + endCasDur)}) sentido garagem`,
          lineCode: adjLine,
        });
        trackCasamentos += 1;
      }
    }

    const carNum =
      i === 0 && preloadedCar
        ? preloadedCar.split('/')[1]?.trim() || String(baseCarPrefix)
        : String(baseCarPrefix + i * 3);
    const tableCode = `T-${String(4 + i * 2).padStart(2, '0')}`;

    const prodKm = Math.round((workMinutesTarget / Math.max(20, avgTripMinutes)) * 14.5);
    const deadKm = enableCasamentos
      ? Number((garageDistanceKm * (trackCasamentos > 0 ? 0.65 : 1.35)).toFixed(1))
      : Number((garageDistanceKm * 2.1).toFixed(1));

    totalProductiveKm += prodKm;
    totalDeadheadKmDaily += deadKm;
    totalCasamentos += trackCasamentos;

    tracks.push({
      id: `track-${line.code}-${i}`,
      vehicleCode: carNum,
      tableCode,
      vehicleLabel: `Carro ${carNum} • ${tableCode}`,
      driverName: DRIVER_POOL[i % DRIVER_POOL.length],
      shiftSummary: `${formatMinutesAsHHMM(shiftStart)}–${formatMinutesAsHHMM(
        secondTripStart + actualTrip2Min
      )}`,
      blocks,
      productiveKm: prodKm,
      deadheadKm: deadKm,
      casamentosCount: trackCasamentos,
      interjornadaHours: Math.max(minInterjornadaHours, 12.2),
    });
  }

  // Scale monthly numbers to full fleet size
  const fleetScale = availableFleet / trackCount;
  const baseCostPerKm =
    rules.fuelCostPerKm + rules.maintenanceCostPerKm + rules.laborCostPerKm;
  const scaleFactor =
    scaleModel === '5x2-8h'
      ? 0.96
      : scaleModel === '4x3-10h'
      ? 1.02
      : scaleModel === '5x2-6h'
      ? 0.93
      : 0.98;

  const projectedDeadheadKmNoCas = Math.round(
    garageDistanceKm * 2.1 * availableFleet * 22 * 0.16
  );
  const projectedDeadheadKm = enableCasamentos
    ? Math.round(totalDeadheadKmDaily * fleetScale * 22 * 0.16)
    : projectedDeadheadKmNoCas;

  const totalFleetKmMonth = Math.max(
    1000,
    Math.round(totalProductiveKm * fleetScale * 22 * 0.16) + projectedDeadheadKm
  );
  const projectedDeadheadPct = Number(
    ((projectedDeadheadKm / totalFleetKmMonth) * 100).toFixed(1)
  );

  const deadheadPenalty = 1 + (projectedDeadheadPct / 100) * 0.48;
  const estimatedCostPerKm = Number(
    (baseCostPerKm * scaleFactor * (enableCasamentos ? 0.94 : 1.06) * (deadheadPenalty / 1.06)).toFixed(2)
  );
  const baselineCostPerKm = Number((line.costPerKm5x2 * (baseCostPerKm / 6.58)).toFixed(2));

  const revRatio = rules.avgRevenuePerKm / 7.94;
  const estimatedRevenuePerKm = Number(
    (line.revenuePerKm * revRatio * (enableCasamentos ? 1.045 : 1.0)).toFixed(2)
  );
  const operationalBalancePerKm = Number(
    (estimatedRevenuePerKm - estimatedCostPerKm).toFixed(2)
  );

  const deadheadSavedKmMonth = Math.max(
    0,
    projectedDeadheadKmNoCas - projectedDeadheadKm
  );

  return {
    tracks,
    estimatedCostPerKm,
    estimatedRevenuePerKm,
    operationalBalancePerKm,
    projectedDeadheadKm,
    projectedDeadheadPct,
    deadheadSavedKmMonth,
    totalCasamentos: Math.round(totalCasamentos * fleetScale),
    cltCompliant: minInterjornadaHours >= rules.minInterjornadaHours,
    baselineCostPerKm,
  };
}

export function exportScheduleToCSV(
  lineName: string,
  result: GeneratedScheduleResult
) {
  const header = [
    'Linha',
    'Veiculo',
    'Tabela',
    'Motorista',
    'Tipo_Bloco',
    'Inicio',
    'Fim',
    'Descricao',
    'KM_Produtiva_Dia',
    'KM_Morta_Dia',
  ].join(';');

  const rows: string[] = [header];
  result.tracks.forEach((track) => {
    track.blocks
      .filter((b) => b.type !== 'gap')
      .forEach((block) => {
        const typeLabel =
          block.type === 'trip'
            ? 'Viagem Normal'
            : block.type === 'break'
            ? 'Intervalo Intrajornada'
            : 'Casamento Suplementar';
        rows.push(
          [
            lineName,
            track.vehicleCode,
            track.tableCode,
            track.driverName,
            typeLabel,
            formatMinutesAsHHMM(block.startMin),
            formatMinutesAsHHMM(block.endMin),
            block.label,
            String(track.productiveKm),
            String(track.deadheadKm).replace('.', ','),
          ].join(';')
        );
      });
  });

  const blob = new Blob(['\uFEFF' + rows.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const slug = lineName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  link.setAttribute('download', `quadro_gerado_${slug || 'escalatransp'}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
