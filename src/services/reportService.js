import { getProject } from './projectService.js';
import { getTimeEntries, getHoursByWorker, getHoursBySection, getTotalHoursByProject } from './timeService.js';
import { getMaterialsByProject } from './materialService.js';
import { formatDate, formatNumber, formatHours, formatPercent, calculateDuration, calculateProgress } from '../utils/formatters.js';
import { APP_NAME } from '../utils/constants.js';

export async function compileReportData(projectId) {
  const project = await getProject(projectId);
  if (!project) throw new Error('Proyecto no encontrado');

  const [totalHours, hoursByWorker, hoursBySection, materials, timeEntries] = await Promise.all([
    getTotalHoursByProject(projectId),
    getHoursByWorker(projectId),
    getHoursBySection(projectId),
    getMaterialsByProject(projectId),
    getTimeEntries(projectId),
  ]);

  const progress = calculateProgress(project.fechaInicio, project.fechaFin);
  const duration = calculateDuration(project.fechaInicio, project.fechaFin);

  return { project, totalHours, hoursByWorker, hoursBySection, materials, timeEntries, progress, duration };
}

export function generateReportHTML(data) {
  const { project, totalHours, hoursByWorker, hoursBySection, materials, progress, duration } = data;
  const now = new Date();

  // Generate narrative text
  const narrative = generateNarrative(data);

  let html = `
    <div class="report-header">
      <h1>${APP_NAME}</h1>
      <p style="font-size: 1.1rem; color: #6b7280;">Reporte del Proyecto</p>
      <h2 style="border: none; margin: 8px 0 0; padding: 0; color: #1a1a2e;">${project.nombre}</h2>
    </div>

    <div class="report-meta">
      <div class="report-meta-item">
        <div class="report-meta-label">Cliente</div>
        <div class="report-meta-value">${project.cliente || '—'}</div>
      </div>
      <div class="report-meta-item">
        <div class="report-meta-label">Fecha de Inicio</div>
        <div class="report-meta-value">${formatDate(project.fechaInicio)}</div>
      </div>
      <div class="report-meta-item">
        <div class="report-meta-label">Fecha de Fin</div>
        <div class="report-meta-value">${formatDate(project.fechaFin)}</div>
      </div>
      <div class="report-meta-item">
        <div class="report-meta-label">Duración</div>
        <div class="report-meta-value">${duration}</div>
      </div>
      <div class="report-meta-item">
        <div class="report-meta-label">Estado</div>
        <div class="report-meta-value">${project.estado === 'finalizado' ? 'Finalizado' : 'En progreso'}</div>
      </div>
      <div class="report-meta-item">
        <div class="report-meta-label">Progreso</div>
        <div class="report-meta-value">${formatPercent(progress)}</div>
      </div>
      <div class="report-meta-item">
        <div class="report-meta-label">Total de Horas</div>
        <div class="report-meta-value">${formatHours(totalHours)}</div>
      </div>
      <div class="report-meta-item">
        <div class="report-meta-label">Trabajadores</div>
        <div class="report-meta-value">${hoursByWorker.length}</div>
      </div>
    </div>

    <h2>Resumen Ejecutivo</h2>
    <p>${narrative}</p>
  `;

  if (hoursByWorker.length > 0) {
    html += `<h2>Horas por Trabajador</h2><table><thead><tr><th>Trabajador</th><th>Horas</th><th>% del Total</th></tr></thead><tbody>`;
    hoursByWorker.sort((a, b) => b.horas - a.horas).forEach(w => {
      const pct = totalHours > 0 ? ((w.horas / totalHours) * 100).toFixed(1) : 0;
      html += `<tr><td>${w.trabajador}</td><td>${formatNumber(w.horas, 1)}</td><td>${pct}%</td></tr>`;
    });
    html += `</tbody></table>`;
  }

  if (hoursBySection.length > 0) {
    html += `<h2>Horas por Sección</h2><table><thead><tr><th>Sección</th><th>Horas</th><th>% del Total</th></tr></thead><tbody>`;
    hoursBySection.sort((a, b) => b.horas - a.horas).forEach(s => {
      const pct = totalHours > 0 ? ((s.horas / totalHours) * 100).toFixed(1) : 0;
      html += `<tr><td>${s.seccion}</td><td>${formatNumber(s.horas, 1)}</td><td>${pct}%</td></tr>`;
    });
    html += `</tbody></table>`;
  }

  if (materials.length > 0) {
    html += `<h2>Materiales Utilizados</h2><table><thead><tr><th>Material</th><th>Cantidad</th><th>Unidad</th></tr></thead><tbody>`;
    materials.forEach(m => {
      html += `<tr><td>${m.nombre}</td><td>${formatNumber(m.cantidad, 2)}</td><td>${m.unidad}</td></tr>`;
    });
    html += `</tbody></table>`;
  }

  html += `
    <div class="report-footer">
      <p>Reporte generado automáticamente por ${APP_NAME}</p>
      <p>${formatDate(now.toISOString())} — ${now.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}</p>
    </div>
  `;

  return html;
}

function generateNarrative(data) {
  const { project, totalHours, hoursByWorker, hoursBySection, materials, progress, duration } = data;

  let text = `El proyecto "${project.nombre}"`;
  if (project.cliente) text += `, para el cliente ${project.cliente},`;

  if (progress >= 100 || project.estado === 'finalizado') {
    text += ` ha sido completado exitosamente.`;
  } else {
    text += ` se encuentra actualmente en progreso con un avance del ${formatPercent(progress)}.`;
  }

  text += ` El proyecto tiene una duración planificada de ${duration}, iniciando el ${formatDate(project.fechaInicio)} y con fecha de término programada para el ${formatDate(project.fechaFin)}.`;

  if (totalHours > 0) {
    text += ` Se han registrado un total de ${formatHours(totalHours)} de trabajo`;
    if (hoursByWorker.length > 0) {
      text += `, distribuidas entre ${hoursByWorker.length} trabajador${hoursByWorker.length > 1 ? 'es' : ''}`;
      const topWorker = hoursByWorker.sort((a, b) => b.horas - a.horas)[0];
      text += `. El trabajador con mayor participación es ${topWorker.trabajador} con ${formatHours(topWorker.horas)}`;
    }
    text += '.';
  } else {
    text += ' Aún no se han registrado horas de trabajo.';
  }

  if (hoursBySection.length > 0) {
    const topSection = hoursBySection.sort((a, b) => b.horas - a.horas)[0];
    text += ` La sección con mayor carga de trabajo es "${topSection.seccion}" con ${formatHours(topSection.horas)}.`;
  }

  if (materials.length > 0) {
    text += ` Se han utilizado ${materials.length} tipo${materials.length > 1 ? 's' : ''} de materiales en el proyecto.`;
  } else {
    text += ' No se han registrado materiales hasta el momento.';
  }

  return text;
}

export async function exportToPDF(data) {
  const { jsPDF } = await import('jspdf');
  await import('jspdf-autotable');

  const { project, totalHours, hoursByWorker, hoursBySection, materials, progress, duration } = data;
  const pdf = new jsPDF('p', 'mm', 'letter');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const margin = 20;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  // Header gradient bar
  pdf.setFillColor(124, 58, 237);
  pdf.rect(0, 0, pageWidth, 4, 'F');

  // Title
  y += 10;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(20);
  pdf.setTextColor(30, 30, 50);
  pdf.text(APP_NAME, pageWidth / 2, y, { align: 'center' });

  y += 8;
  pdf.setFontSize(11);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(107, 114, 128);
  pdf.text('Reporte del Proyecto', pageWidth / 2, y, { align: 'center' });

  y += 8;
  pdf.setFontSize(16);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(30, 30, 50);
  pdf.text(project.nombre, pageWidth / 2, y, { align: 'center' });

  // Divider
  y += 6;
  pdf.setDrawColor(124, 58, 237);
  pdf.setLineWidth(0.8);
  pdf.line(margin, y, pageWidth - margin, y);

  // Project info
  y += 10;
  const infoData = [
    ['Cliente', project.cliente || '—'],
    ['Fecha Inicio', formatDate(project.fechaInicio)],
    ['Fecha Fin', formatDate(project.fechaFin)],
    ['Duración', duration],
    ['Estado', project.estado === 'finalizado' ? 'Finalizado' : 'En progreso'],
    ['Progreso', formatPercent(progress)],
    ['Total Horas', formatHours(totalHours)],
    ['Trabajadores', String(hoursByWorker.length)],
  ];

  pdf.autoTable({
    startY: y,
    body: infoData,
    theme: 'plain',
    margin: { left: margin, right: margin },
    styles: { fontSize: 9, cellPadding: 2.5 },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 40, textColor: [55, 65, 81] },
      1: { textColor: [107, 114, 128] },
    },
  });

  y = pdf.lastAutoTable.finalY + 10;

  // Narrative
  pdf.setFontSize(13);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(30, 30, 50);
  pdf.text('Resumen Ejecutivo', margin, y);
  y += 6;
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(75, 85, 99);
  const narrative = generateNarrative(data);
  const lines = pdf.splitTextToSize(narrative, contentWidth);
  pdf.text(lines, margin, y);
  y += lines.length * 4.5 + 8;

  // Check page break
  const checkPageBreak = (needed) => {
    if (y + needed > pdf.internal.pageSize.getHeight() - 20) {
      pdf.addPage();
      y = margin;
    }
  };

  // Hours by Worker
  if (hoursByWorker.length > 0) {
    checkPageBreak(40);
    pdf.setFontSize(13);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(30, 30, 50);
    pdf.text('Horas por Trabajador', margin, y);
    y += 4;

    pdf.autoTable({
      startY: y,
      head: [['Trabajador', 'Horas', '% del Total']],
      body: hoursByWorker.sort((a, b) => b.horas - a.horas).map(w => [
        w.trabajador,
        formatNumber(w.horas, 1),
        totalHours > 0 ? `${((w.horas / totalHours) * 100).toFixed(1)}%` : '0%',
      ]),
      margin: { left: margin, right: margin },
      headStyles: { fillColor: [124, 58, 237], fontSize: 9 },
      bodyStyles: { fontSize: 9 },
      alternateRowStyles: { fillColor: [249, 250, 251] },
    });
    y = pdf.lastAutoTable.finalY + 10;
  }

  // Hours by Section
  if (hoursBySection.length > 0) {
    checkPageBreak(40);
    pdf.setFontSize(13);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(30, 30, 50);
    pdf.text('Horas por Sección', margin, y);
    y += 4;

    pdf.autoTable({
      startY: y,
      head: [['Sección', 'Horas', '% del Total']],
      body: hoursBySection.sort((a, b) => b.horas - a.horas).map(s => [
        s.seccion,
        formatNumber(s.horas, 1),
        totalHours > 0 ? `${((s.horas / totalHours) * 100).toFixed(1)}%` : '0%',
      ]),
      margin: { left: margin, right: margin },
      headStyles: { fillColor: [6, 182, 212], fontSize: 9 },
      bodyStyles: { fontSize: 9 },
      alternateRowStyles: { fillColor: [249, 250, 251] },
    });
    y = pdf.lastAutoTable.finalY + 10;
  }

  // Materials
  if (materials.length > 0) {
    checkPageBreak(40);
    pdf.setFontSize(13);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(30, 30, 50);
    pdf.text('Materiales Utilizados', margin, y);
    y += 4;

    pdf.autoTable({
      startY: y,
      head: [['Material', 'Cantidad', 'Unidad']],
      body: materials.map(m => [m.nombre, formatNumber(m.cantidad, 2), m.unidad]),
      margin: { left: margin, right: margin },
      headStyles: { fillColor: [16, 185, 129], fontSize: 9 },
      bodyStyles: { fontSize: 9 },
      alternateRowStyles: { fillColor: [249, 250, 251] },
    });
    y = pdf.lastAutoTable.finalY + 10;
  }

  // Footer
  const pageHeight = pdf.internal.pageSize.getHeight();
  pdf.setDrawColor(229, 231, 235);
  pdf.setLineWidth(0.3);
  pdf.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
  pdf.setFontSize(7);
  pdf.setTextColor(156, 163, 175);
  const now = new Date();
  pdf.text(`Generado por ${APP_NAME} — ${formatDate(now.toISOString())} ${now.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}`, pageWidth / 2, pageHeight - 10, { align: 'center' });

  pdf.save(`Reporte_${project.nombre.replace(/\s+/g, '_')}_${now.toISOString().split('T')[0]}.pdf`);
}
