import ExcelJS from 'exceljs';
import { i18n } from '../i18n/index.js';
import { resolveRelationLabel } from './dataService.js';

const NUMERIC_SUM_KEYS = new Set(['totalPrice', 'price', 'capacity', 'priceSupplement', 'loyaltyPoints']);

const getRawExcelValue = (col, row) => {
  const raw = row[col.key];
  if (col.relation) return resolveRelationLabel(col.relation, raw, '—');
  if (col.type === 'occupancy') {
    const cap = Number(row.totalSeats || 0);
    return cap > 0 ? Number(row.bookedSeats || 0) / cap : 0;
  }
  if (Array.isArray(raw)) return raw.join(' - ');
  if (col.translateValue || typeof raw === 'boolean') return i18n.translateValue(raw);
  if (col.type === 'number' || NUMERIC_SUM_KEYS.has(col.key) || col.key === 'rating' || col.key === 'duration') {
    return Number(raw ?? 0);
  }
  return raw ?? '—';
};

/**
 * Génère un vrai fichier Excel (.xlsx) mis en forme :
 * - Bannière CinéStar sombre + filet vermillon
 * - En-têtes figés avec AutoFilter
 * - Lignes zébrées, bordures fines, formats numériques (MAD, %, min)
 * - Largeurs de colonnes ajustées automatiquement
 * - Ligne de totaux / moyennes en bas de tableau
 */
export const exportEntityExcel = async (entityKey, columns = [], rows = []) => {
  try {
    const lang = i18n.getLanguage();
    const entityTitle = i18n.t(`entities.${entityKey}.plural`);
    const dateStr = new Date().toLocaleDateString(lang === 'ar' ? 'ar-MA' : lang === 'en' ? 'en-US' : 'fr-FR');
    const colCount = Math.max(1, columns.length);

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'CinéStar';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet(entityTitle.slice(0, 31), {
      views: [{ state: 'frozen', ySplit: 4, rightToLeft: lang === 'ar' }],
    });

    // Title banner (row 1)
    sheet.mergeCells(1, 1, 1, colCount);
    const titleCell = sheet.getCell(1, 1);
    titleCell.value = `CINÉSTAR  —  ${entityTitle.toUpperCase()}`;
    titleCell.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF101010' } };
    titleCell.alignment = { vertical: 'middle', horizontal: lang === 'ar' ? 'right' : 'left', indent: 1 };
    sheet.getRow(1).height = 34;

    // Subtitle metadata (row 2)
    sheet.mergeCells(2, 1, 2, colCount);
    const subCell = sheet.getCell(2, 1);
    subCell.value = `${dateStr}  •  ${rows.length} ${entityTitle.toLowerCase()}  •  EMSI 2026-2027`;
    subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FFF8FAFC' } };
    subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC81E3A' } };
    subCell.alignment = { vertical: 'middle', horizontal: lang === 'ar' ? 'right' : 'left', indent: 1 };
    sheet.getRow(2).height = 20;

    // Spacer row 3
    sheet.getRow(3).height = 8;

    // Column headers (row 4)
    const headerRow = sheet.getRow(4);
    columns.forEach((col, idx) => {
      const cell = headerRow.getCell(idx + 1);
      cell.value = i18n.t(`fields.${col.key}`);
      cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F1F1F' } };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFC81E3A' } },
        bottom: { style: 'medium', color: { argb: 'FFC81E3A' } },
        left: { style: 'thin', color: { argb: 'FF333333' } },
        right: { style: 'thin', color: { argb: 'FF333333' } },
      };
    });
    headerRow.height = 26;

    // Data rows
    rows.forEach((row, rIdx) => {
      const excelRow = sheet.getRow(5 + rIdx);
      const isAlt = rIdx % 2 === 1;
      columns.forEach((col, cIdx) => {
        const cell = excelRow.getCell(cIdx + 1);
        const val = getRawExcelValue(col, row);
        cell.value = val;
        cell.font = { name: 'Calibri', size: 10.5, bold: Boolean(col.primary), color: { argb: 'FF171614' } };
        if (isAlt) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F3EE' } };
        }
        if (col.suffix === 'MAD' || col.key === 'totalPrice' || col.key === 'price') {
          cell.numFmt = '#,##0 "MAD"';
          cell.alignment = { vertical: 'middle', horizontal: 'right' };
        } else if (col.type === 'occupancy') {
          cell.numFmt = '0%';
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        } else if (col.key === 'rating') {
          cell.numFmt = '0.0"/10"';
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        } else if (col.suffix === 'min' || col.key === 'duration') {
          cell.numFmt = '0 "min"';
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        } else if (col.type === 'number' || NUMERIC_SUM_KEYS.has(col.key)) {
          cell.numFmt = '#,##0';
          cell.alignment = { vertical: 'middle', horizontal: 'right' };
        } else {
          cell.alignment = {
            vertical: 'middle',
            horizontal: col.badge ? 'center' : (lang === 'ar' ? 'right' : 'left'),
            wrapText: true,
          };
        }
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE1DDD3' } },
          bottom: { style: 'thin', color: { argb: 'FFE1DDD3' } },
          left: { style: 'thin', color: { argb: 'FFEAE6DE' } },
          right: { style: 'thin', color: { argb: 'FFEAE6DE' } },
        };
      });
      excelRow.height = 22;
    });

    // Summary totals footer row
    const summaryIndex = 5 + rows.length;
    const summaryRow = sheet.getRow(summaryIndex);
    columns.forEach((col, cIdx) => {
      const cell = summaryRow.getCell(cIdx + 1);
      if (cIdx === 0) {
        cell.value = `${i18n.t('common.total').toUpperCase()} (${rows.length})`;
        cell.alignment = { vertical: 'middle', horizontal: lang === 'ar' ? 'right' : 'left' };
      } else if (NUMERIC_SUM_KEYS.has(col.key)) {
        cell.value = rows.reduce((acc, r) => acc + Number(r[col.key] || 0), 0);
        cell.numFmt = col.suffix === 'MAD' || col.key === 'totalPrice' || col.key === 'price' ? '#,##0 "MAD"' : '#,##0';
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
      } else if (col.key === 'rating' && rows.length > 0) {
        cell.value = rows.reduce((acc, r) => acc + Number(r.rating || 0), 0) / rows.length;
        cell.numFmt = '"Moy. "0.0"/10"';
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else if (col.type === 'occupancy' && rows.length > 0) {
        const booked = rows.reduce((acc, r) => acc + Number(r.bookedSeats || 0), 0);
        const total = rows.reduce((acc, r) => acc + Number(r.totalSeats || 0), 0);
        cell.value = total > 0 ? booked / total : 0;
        cell.numFmt = '0%';
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      }
      cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF101010' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEEBE4' } };
      cell.border = {
        top: { style: 'medium', color: { argb: 'FFC81E3A' } },
        bottom: { style: 'medium', color: { argb: 'FF101010' } },
      };
    });
    summaryRow.height = 25;

    // Auto-size columns safely
    columns.forEach((col, cIdx) => {
      const headerLen = String(i18n.t(`fields.${col.key}`)).length;
      const maxCellLen = rows.reduce(
        (max, r) => Math.max(max, String(getRawExcelValue(col, r) ?? '').length),
        0
      );
      sheet.getColumn(cIdx + 1).width = Math.min(42, Math.max(14, Math.max(headerLen, maxCellLen) + 5));
    });

    // Enable Excel AutoFilter on the table headers
    sheet.autoFilter = {
      from: { row: 4, column: 1 },
      to: { row: 4, column: colCount },
    };

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cinemastar_${entityKey}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return true;
  } catch (error) {
    console.error('[exportExcel] Failed:', error);
    return false;
  }
};
