import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const ACCENT = [194, 93, 45]; // terracotta — matches the template

function fmt(n) {
  return `$${parseFloat(n || 0).toFixed(2)}`;
}

function fmtDate(date) {
  return date.toLocaleDateString("en-AU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).replace(/\//g, "-");
}

async function fetchLogoAsBase64(url) {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result || null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function generateQuotePDF({ project, customer, tasks, profile }) {
  const p = profile || {};
  let logoDataUrl = p.logoBase64 || null;
  if (!logoDataUrl && p.logoUrl) {
    logoDataUrl = await fetchLogoAsBase64(p.logoUrl);
  }

  // Composite onto white and capture natural dimensions for aspect-ratio fitting
  let logoNaturalW = 0, logoNaturalH = 0;
  if (logoDataUrl) {
    ({ dataUrl: logoDataUrl, w: logoNaturalW, h: logoNaturalH } = await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0);
        resolve({ dataUrl: c.toDataURL("image/jpeg", 0.92), w: img.width, h: img.height });
      };
      img.onerror = () => resolve({ dataUrl: null, w: 0, h: 0 });
      img.src = logoDataUrl;
    }));
  }

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();   // 210
  const H = doc.internal.pageSize.getHeight();  // 297
  const ml = 15; // left margin
  const mr = W - 15; // right x limit
  const businessName  = p.businessName || "Your Company";
  const taxRate       = p.taxRate ? parseFloat(p.taxRate) : null;
  const subtotal      = project.totalCost || 0;
  const taxAmount     = taxRate ? (subtotal * taxRate) / 100 : 0;
  const grandTotal    = subtotal + taxAmount;

  // Quote number derived from project id (deterministic)
  const quoteNum = (project.id || "000000").slice(-6).toUpperCase().padStart(7, "0");
  const today    = new Date();
  const quoteDate = fmtDate(today);
  const dueDate   = fmtDate(new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000));

  // ── TOP LEFT: Business info ──────────────────────────────────
  let y = 16;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(25, 25, 25);
  doc.text(businessName, ml, y);
  y += 5.5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(90, 90, 90);

  [
    p.contactName || "",
    p.address     || "",
    p.phone       || "",
    p.email       || "",
    p.abn         ? `ABN: ${p.abn}` : "",
    p.taxNumber   ? `Tax No: ${p.taxNumber}` : "",
  ]
    .filter(Boolean)
    .forEach((line) => {
      doc.text(line, ml, y);
      y += 4.5;
    });

  // ── TOP RIGHT: Logo ───────────────────────────────────────────
  const boxW = 52, boxH = 22, boxX = mr - boxW, boxY = 12;
  if (logoDataUrl) {
    // Scale to fit within box while preserving aspect ratio (object-fit: contain)
    const scale = Math.min(boxW / logoNaturalW, boxH / logoNaturalH);
    const imgW = logoNaturalW * scale;
    const imgH = logoNaturalH * scale;
    const imgX = boxX + (boxW - imgW) / 2;
    const imgY = boxY + (boxH - imgH) / 2;
    doc.addImage(logoDataUrl, "JPEG", imgX, imgY, imgW, imgH);
  } else {
    doc.setDrawColor(190, 190, 190);
    doc.setLineWidth(0.25);
    doc.rect(boxX, boxY, boxW, boxH);
    doc.setFontSize(8.5);
    doc.setTextColor(170, 170, 170);
    doc.text("Your Logo", boxX + boxW / 2, boxY + boxH / 2 + 1, { align: "center" });
  }

  // ── BIG TITLE: right-aligned ─────────────────────────────────
  y = Math.max(y, boxY + boxH) + 10;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(30);
  doc.setTextColor(...ACCENT);
  doc.text("PROJECT", mr, y, { align: "right" });
  y += 13;
  doc.text("QUOTE", mr, y, { align: "right" });
  y += 14;

  // ── BILL TO (left) + QUOTE META (right) ──────────────────────
  const metaLabelX = W / 2 + 10;

  // "Bill To" label
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...ACCENT);
  doc.text("Bill To", ml, y);

  // Quote meta rows
  const metaRows = [
    ["Quote #",     quoteNum],
    ["Quote date",  quoteDate],
    ["Due date",    dueDate],
  ];
  metaRows.forEach(([label, value], i) => {
    const ry = y + i * 7;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...ACCENT);
    doc.text(label, metaLabelX, ry);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(50, 50, 50);
    doc.text(value, mr, ry, { align: "right" });
  });

  y += 5;

  // Customer name (large)
  const custName = customer?.name || project.customerName || "—";
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(25, 25, 25);
  doc.text(custName, ml, y);
  y += 6;

  // Customer address lines
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(90, 90, 90);
  [
    customer?.address || project.address || "",
    customer?.email   || "",
    customer?.phone   || "",
  ]
    .filter(Boolean)
    .forEach((line) => {
      doc.text(line, ml, y);
      y += 4.5;
    });

  y += 8;

  // ── ITEMS TABLE ───────────────────────────────────────────────
  const tableBody = tasks.map((task) => {
    const parts = [];
    if (task.materials?.length) {
      const matTotal = task.materials.reduce((s, m) => s + (m.totalCost || 0), 0);
      parts.push(`Materials: ${fmt(matTotal)}`);
    }
    if (task.assignees?.length) {
      const assigneeTotal = task.assignees.reduce((s, l) => s + (l.totalCost || 0), 0);
      parts.push(`Assignees: ${fmt(assigneeTotal)}`);
    }
    const sub = parts.length ? `\n${parts.join("   ")}` : "";
    return [
      "1",
      (task.title || "Task") + sub,
      fmt(task.totalCost),
      fmt(task.totalCost),
    ];
  });

  autoTable(doc, {
    startY: y,
    margin: { left: ml, right: 15 },
    head: [["QTY", "Description", "Unit Price", "Amount"]],
    body: tableBody,
    styles: {
      fontSize: 9,
      cellPadding: { top: 3.5, bottom: 3.5, left: 4, right: 4 },
      textColor: [40, 40, 40],
      lineColor: [220, 220, 220],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: ACCENT,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 9,
    },
    alternateRowStyles: { fillColor: [251, 251, 251] },
    columnStyles: {
      0: { cellWidth: 14, halign: "center" },
      1: { halign: "left" },
      2: { cellWidth: 32, halign: "right" },
      3: { cellWidth: 32, halign: "right" },
    },
    didParseCell: (data) => {
      if (data.section === "head") data.cell.styles.halign = data.column.index === 1 ? "left" : "right";
      if (data.section === "head" && data.column.index === 0) data.cell.styles.halign = "center";
    },
    theme: "grid",
  });

  y = doc.lastAutoTable.finalY + 7;

  // ── TOTALS (right-aligned) ────────────────────────────────────
  const totLabelX = mr - 68;

  if (taxRate) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(70, 70, 70);
    doc.text("Subtotal", totLabelX, y);
    doc.text(fmt(subtotal), mr, y, { align: "right" });
    y += 6;

    doc.text(`Sales Tax (${taxRate}%)`, totLabelX, y);
    doc.text(fmt(taxAmount), mr, y, { align: "right" });
    y += 5;

    doc.setDrawColor(210, 210, 210);
    doc.setLineWidth(0.25);
    doc.line(totLabelX, y, mr, y);
    y += 5;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...ACCENT);
  doc.text("Total (USD)", totLabelX, y);
  doc.text(fmt(grandTotal), mr, y, { align: "right" });

  y += 14;

  // ── TERMS ────────────────────────────────────────────────────
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...ACCENT);
  doc.text("Terms and Conditions", ml, y);
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(80, 80, 80);
  doc.text("Payment is due in 14 days.", ml, y);
  y += 4.5;
  if (businessName) {
    doc.text(`Please make cheques payable to: ${businessName}`, ml, y);
  }

  // ── SIGNATURE LINE (bottom right) ────────────────────────────
  const sigY = Math.max(y + 24, H - 28);
  doc.setDrawColor(100, 100, 100);
  doc.setLineWidth(0.25);
  doc.line(mr - 65, sigY, mr, sigY);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...ACCENT);
  doc.text("customer signature", mr - 32.5, sigY + 4.5, { align: "center" });

  // ── SAVE ────────────────────────────────────────────────────
  const filename = `Quote_${(project.title || "Project").replace(/\s+/g, "_")}_${today.toISOString().slice(0, 10)}.pdf`;
  doc.save(filename);
}
